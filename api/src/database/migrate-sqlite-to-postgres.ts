import '../config/env'
import Database from 'better-sqlite3'
import { createHash } from 'node:crypto'
import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { generateNKeysBetween } from 'fractional-indexing'
import { Client, ClientConfig } from 'pg'

type RawRow = Record<string, unknown>

interface UserRow {
  id: number
  username: string
  password: string
  full_name: string
  created_at: string
}

interface BoardRow {
  id: number
  name: string
  owner_id: number
  columns_version: number
  created_at: string
  updated_at: string
}

interface BoardMemberRow {
  board_id: number
  user_id: number
  role: string
  joined_at: string
}

interface BoardColumnRow {
  id: number
  board_id: number
  title: string
  position: string
  created_at: string
}

interface TaskRow {
  id: number
  column_id: number
  title: string
  description: string | null
  position: string
  version: number
  created_at: string
  updated_at: string
}

interface LegacyBoardColumnRow extends Omit<BoardColumnRow, 'position'> {
  position: number
}

interface LegacyTaskRow extends Omit<TaskRow, 'position'> {
  position: number
}

interface SourceData {
  users: UserRow[]
  boards: BoardRow[]
  board_members: BoardMemberRow[]
  board_columns: BoardColumnRow[]
  tasks: TaskRow[]
}

interface CliOptions {
  sourcePath?: string
  verifyOnly: boolean
  truncateTarget: boolean
  confirmProduction: boolean
}

const REQUIRED_TABLES = [
  'users',
  'boards',
  'board_members',
  'board_columns',
  'tasks',
] as const

const ALL_TARGET_TABLES = [...REQUIRED_TABLES, 'health_checks'] as const

const REQUIRED_MIGRATIONS = [
  'InitialSchema1700000000000',
  'CreateTableHealthCheck1793725003657',
  'ConvertPositionsToFractionalIndexing1798156800000',
]

const TIMESTAMP_COLUMNS: Record<keyof SourceData, string[]> = {
  users: ['created_at'],
  boards: ['created_at', 'updated_at'],
  board_members: ['joined_at'],
  board_columns: ['created_at'],
  tasks: ['created_at', 'updated_at'],
}

const ISO_UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/

function printUsage(): void {
  console.log(`Usage:
  npm run db:copy-sqlite -- --source <path-to-sqlite> [--truncate-target] [--confirm-production]
  npm run db:verify-migration -- --source <path-to-sqlite>

Options / env:
  --source <path>        SQLite source path (or SQLITE_SOURCE_PATH). No implicit prod default.
  --verify-only          Compare an existing PostgreSQL target with SQLite, no copy.
  --truncate-target      Allow replacing existing target data (inside one transaction).
  --confirm-production   Required when NODE_ENV=production.`)
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    verifyOnly: false,
    truncateTarget: false,
    confirmProduction: false,
  }

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]

    if (arg === '--help' || arg === '-h') {
      printUsage()
      process.exit(0)
    }

    if (arg === '--verify-only') {
      options.verifyOnly = true
    } else if (arg === '--truncate-target') {
      options.truncateTarget = true
    } else if (arg === '--confirm-production') {
      options.confirmProduction = true
    } else if (arg === '--source') {
      const value = argv[index + 1]
      if (!value) {
        throw new Error('Missing value for --source')
      }
      options.sourcePath = value
      index += 1
    } else if (arg.startsWith('--source=')) {
      options.sourcePath = arg.slice('--source='.length)
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`)
    } else if (options.sourcePath === undefined) {
      options.sourcePath = arg
    } else {
      throw new Error(`Unexpected argument: ${arg}`)
    }
  }

  if (options.verifyOnly && options.truncateTarget) {
    throw new Error('--truncate-target cannot be used with --verify-only')
  }

  return options
}

function requireString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Invalid string for ${label}: ${String(value)}`)
  }
  return value
}

function requireNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid number for ${label}: ${String(value)}`)
  }
  return value
}

function nullableString(value: unknown, label: string): string | null {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value !== 'string') {
    throw new Error(`Invalid nullable string for ${label}`)
  }
  return value
}

function normalizeTimestamp(value: unknown, label: string): string {
  const raw = requireString(value, label).trim()

  if (ISO_UTC_PATTERN.test(raw)) {
    return raw
  }

  const sqliteMatch =
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?$/.exec(raw)
  if (sqliteMatch) {
    const millis = (sqliteMatch[3] ?? '0').padEnd(3, '0').slice(0, 3)
    return `${sqliteMatch[1]}T${sqliteMatch[2]}.${millis}Z`
  }

  const parsed = new Date(raw)
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString()
  }

  throw new Error(`Unsupported timestamp format for ${label}: ${raw}`)
}

function openSqliteSource(sourcePath: string) {
  return new Database(sourcePath, { readonly: true, fileMustExist: true })
}

function readSourceData(
  sqlite: ReturnType<typeof openSqliteSource>,
): SourceData {
  const integrity = sqlite.pragma('integrity_check', { simple: true })
  if (integrity !== 'ok') {
    throw new Error(`SQLite integrity_check failed: ${String(integrity)}`)
  }

  const fkViolations = sqlite.pragma('foreign_key_check') as RawRow[]
  if (fkViolations.length > 0) {
    throw new Error(
      `SQLite foreign_key_check found ${fkViolations.length} violation(s)`,
    )
  }

  const existingTables = new Set(
    (
      sqlite
        .prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`)
        .all() as { name: string }[]
    ).map((row) => row.name),
  )
  for (const table of REQUIRED_TABLES) {
    if (!existingTables.has(table)) {
      throw new Error(`SQLite source is missing table "${table}"`)
    }
  }

  const duplicates = sqlite
    .prepare(
      `SELECT lower(username) AS username, COUNT(*) AS count
       FROM users GROUP BY lower(username) HAVING COUNT(*) > 1`,
    )
    .all() as { username: string; count: number }[]
  if (duplicates.length > 0) {
    throw new Error(
      `SQLite source has duplicate case-insensitive usernames: ${duplicates
        .map((row) => `${row.username} (${row.count})`)
        .join(', ')}`,
    )
  }

  const users = (
    sqlite
      .prepare(
        `SELECT id, username, password, full_name, created_at
         FROM users ORDER BY id`,
      )
      .all() as RawRow[]
  ).map((row): UserRow => {
    const id = requireNumber(row.id, 'users.id')
    return {
      id,
      username: requireString(row.username, `users[${id}].username`),
      password: requireString(row.password, `users[${id}].password`),
      full_name: requireString(row.full_name, `users[${id}].full_name`),
      created_at: normalizeTimestamp(row.created_at, `users[${id}].created_at`),
    }
  })

  const boards = (
    sqlite
      .prepare(
        `SELECT id, name, owner_id, columns_version, created_at, updated_at
         FROM boards ORDER BY id`,
      )
      .all() as RawRow[]
  ).map((row): BoardRow => {
    const id = requireNumber(row.id, 'boards.id')
    return {
      id,
      name: requireString(row.name, `boards[${id}].name`),
      owner_id: requireNumber(row.owner_id, `boards[${id}].owner_id`),
      columns_version: requireNumber(
        row.columns_version,
        `boards[${id}].columns_version`,
      ),
      created_at: normalizeTimestamp(
        row.created_at,
        `boards[${id}].created_at`,
      ),
      updated_at: normalizeTimestamp(
        row.updated_at,
        `boards[${id}].updated_at`,
      ),
    }
  })

  const boardMembers = (
    sqlite
      .prepare(
        `SELECT board_id, user_id, role, joined_at
         FROM board_members ORDER BY board_id, user_id`,
      )
      .all() as RawRow[]
  ).map((row): BoardMemberRow => {
    const boardId = requireNumber(row.board_id, 'board_members.board_id')
    const userId = requireNumber(row.user_id, 'board_members.user_id')
    return {
      board_id: boardId,
      user_id: userId,
      role: requireString(row.role, `board_members[${boardId},${userId}].role`),
      joined_at: normalizeTimestamp(
        row.joined_at,
        `board_members[${boardId},${userId}].joined_at`,
      ),
    }
  })

  const legacyBoardColumns = (
    sqlite
      .prepare(
        `SELECT id, board_id, title, position, created_at
         FROM board_columns ORDER BY id`,
      )
      .all() as RawRow[]
  ).map((row): LegacyBoardColumnRow => {
    const id = requireNumber(row.id, 'board_columns.id')
    return {
      id,
      board_id: requireNumber(row.board_id, `board_columns[${id}].board_id`),
      title: requireString(row.title, `board_columns[${id}].title`),
      position: requireNumber(row.position, `board_columns[${id}].position`),
      created_at: normalizeTimestamp(
        row.created_at,
        `board_columns[${id}].created_at`,
      ),
    }
  })

  const legacyTasks = (
    sqlite
      .prepare(
        `SELECT id, column_id, title, description, position, version, created_at, updated_at
         FROM tasks ORDER BY id`,
      )
      .all() as RawRow[]
  ).map((row): LegacyTaskRow => {
    const id = requireNumber(row.id, 'tasks.id')
    return {
      id,
      column_id: requireNumber(row.column_id, `tasks[${id}].column_id`),
      title: requireString(row.title, `tasks[${id}].title`),
      description: nullableString(row.description, `tasks[${id}].description`),
      position: requireNumber(row.position, `tasks[${id}].position`),
      version: requireNumber(row.version, `tasks[${id}].version`),
      created_at: normalizeTimestamp(row.created_at, `tasks[${id}].created_at`),
      updated_at: normalizeTimestamp(row.updated_at, `tasks[${id}].updated_at`),
    }
  })

  const boardColumns = convertBoardColumnPositions(legacyBoardColumns)
  const tasks = convertTaskPositions(legacyTasks)

  return {
    users,
    boards,
    board_members: boardMembers,
    board_columns: boardColumns,
    tasks,
  }
}

function convertBoardColumnPositions(
  rows: LegacyBoardColumnRow[],
): BoardColumnRow[] {
  const positionsById = new Map<number, string>()
  const groups = new Map<number, LegacyBoardColumnRow[]>()

  for (const row of rows) {
    const group = groups.get(row.board_id) ?? []
    group.push(row)
    groups.set(row.board_id, group)
  }

  for (const group of groups.values()) {
    const ordered = [...group].sort(
      (left, right) => left.position - right.position || left.id - right.id,
    )
    const positions = generateNKeysBetween(null, null, ordered.length)
    ordered.forEach((row, index) => positionsById.set(row.id, positions[index]))
  }

  return rows.map((row) => ({
    ...row,
    position: positionsById.get(row.id)!,
  }))
}

function convertTaskPositions(rows: LegacyTaskRow[]): TaskRow[] {
  const positionsById = new Map<number, string>()
  const groups = new Map<number, LegacyTaskRow[]>()

  for (const row of rows) {
    const group = groups.get(row.column_id) ?? []
    group.push(row)
    groups.set(row.column_id, group)
  }

  for (const group of groups.values()) {
    const ordered = [...group].sort(
      (left, right) => left.position - right.position || left.id - right.id,
    )
    const positions = generateNKeysBetween(null, null, ordered.length)
    ordered.forEach((row, index) => positionsById.set(row.id, positions[index]))
  }

  return rows.map((row) => ({
    ...row,
    position: positionsById.get(row.id)!,
  }))
}

function createClientConfig(): ClientConfig {
  const username = process.env.DB_USERNAME
  const database = process.env.DB_NAME
  if (!username || !database) {
    throw new Error('Missing DB_USERNAME / DB_NAME environment variables')
  }

  return {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: username,
    password: process.env.DB_PASSWORD,
    database,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  }
}

async function assertMigrationsApplied(client: Client): Promise<void> {
  const table = await client.query<{ table_name: string | null }>(
    `SELECT to_regclass('public.migrations')::text AS table_name`,
  )
  if (!table.rows[0]?.table_name) {
    throw new Error(
      'Target migrations table does not exist. Run migration:run first.',
    )
  }

  const applied = await client.query<{ name: string }>(
    `SELECT name FROM migrations ORDER BY id`,
  )
  const names = new Set(applied.rows.map((row) => row.name))
  const missing = REQUIRED_MIGRATIONS.filter((name) => !names.has(name))
  if (missing.length > 0) {
    throw new Error(
      `Target is missing migrations: ${missing.join(', ')}. Run migration:run first.`,
    )
  }

  console.log(`[OK] migrations applied: ${[...names].join(', ')}`)
}

async function getTargetCounts(
  client: Client,
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {}

  for (const table of ALL_TARGET_TABLES) {
    const result = await client.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM "${table}"`,
    )
    counts[table] = result.rows[0].count
  }

  return counts
}

async function assertTargetEmptyOrAllowed(
  client: Client,
  truncateTarget: boolean,
): Promise<void> {
  const counts = await getTargetCounts(client)
  const nonEmpty = Object.entries(counts).filter(([, count]) => count > 0)

  if (nonEmpty.length > 0 && !truncateTarget) {
    throw new Error(
      `Target already contains data (${nonEmpty
        .map(([table, count]) => `${table}=${count}`)
        .join(
          ', ',
        )}). Refusing to overwrite. Use --truncate-target explicitly.`,
    )
  }
}

async function insertSourceData(
  client: Client,
  data: SourceData,
): Promise<void> {
  for (const row of data.users) {
    await client.query(
      `INSERT INTO users (id, username, password, full_name, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [row.id, row.username, row.password, row.full_name, row.created_at],
    )
  }

  for (const row of data.boards) {
    await client.query(
      `INSERT INTO boards (id, name, owner_id, columns_version, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        row.id,
        row.name,
        row.owner_id,
        row.columns_version,
        row.created_at,
        row.updated_at,
      ],
    )
  }

  for (const row of data.board_members) {
    await client.query(
      `INSERT INTO board_members (board_id, user_id, role, joined_at)
       VALUES ($1, $2, $3, $4)`,
      [row.board_id, row.user_id, row.role, row.joined_at],
    )
  }

  for (const row of data.board_columns) {
    await client.query(
      `INSERT INTO board_columns (id, board_id, title, position, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [row.id, row.board_id, row.title, row.position, row.created_at],
    )
  }

  for (const row of data.tasks) {
    await client.query(
      `INSERT INTO tasks (id, column_id, title, description, position, version, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        row.id,
        row.column_id,
        row.title,
        row.description,
        row.position,
        row.version,
        row.created_at,
        row.updated_at,
      ],
    )
  }

  console.log(
    `[OK] inserted users=${data.users.length} boards=${data.boards.length} board_members=${data.board_members.length} board_columns=${data.board_columns.length} tasks=${data.tasks.length} (health_checks skipped)`,
  )
}

async function resetSequences(client: Client): Promise<void> {
  const tables = ['users', 'boards', 'board_columns', 'tasks']

  for (const table of tables) {
    await client.query(
      `SELECT setval(
         pg_get_serial_sequence('${table}', 'id'),
         COALESCE((SELECT MAX(id) FROM "${table}"), 0) + 1,
         false
       )`,
    )
  }
}

function checksum(rows: unknown[]): string {
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex')
}

function tableChecks(data: SourceData): {
  table: keyof SourceData
  select: string
  maxId?: number
}[] {
  const maxId = (rows: { id: number }[]) =>
    rows.length === 0 ? 0 : Math.max(...rows.map((row) => row.id))

  return [
    {
      table: 'users',
      select: `SELECT id, username, password, full_name, created_at
               FROM users ORDER BY id`,
      maxId: maxId(data.users),
    },
    {
      table: 'boards',
      select: `SELECT id, name, owner_id, columns_version, created_at, updated_at
               FROM boards ORDER BY id`,
      maxId: maxId(data.boards),
    },
    {
      table: 'board_members',
      select: `SELECT board_id, user_id, role, joined_at
               FROM board_members ORDER BY board_id, user_id`,
    },
    {
      table: 'board_columns',
      select: `SELECT id, board_id, title, position, created_at
               FROM board_columns ORDER BY id`,
      maxId: maxId(data.board_columns),
    },
    {
      table: 'tasks',
      select: `SELECT id, column_id, title, description, position, version, created_at, updated_at
               FROM tasks ORDER BY id`,
      maxId: maxId(data.tasks),
    },
  ]
}

function assertIsoTimestamps(
  table: keyof SourceData,
  rows: RawRow[],
  errors: string[],
): void {
  const columns = TIMESTAMP_COLUMNS[table]

  for (const row of rows) {
    for (const column of columns) {
      const value = row[column]
      if (typeof value !== 'string' || !ISO_UTC_PATTERN.test(value)) {
        errors.push(
          `${table}.${column} has non-ISO timestamp value: ${String(value)}`,
        )
      }
    }
  }
}

async function verifyData(client: Client, data: SourceData): Promise<void> {
  const errors: string[] = []

  for (const check of tableChecks(data)) {
    const sourceRows = data[check.table] as unknown as RawRow[]
    const targetResult = await client.query<RawRow>(check.select)
    const targetRows = targetResult.rows

    assertIsoTimestamps(check.table, targetRows, errors)

    const sourceCount = sourceRows.length
    const targetCount = targetRows.length
    const sourceChecksum = checksum(sourceRows)
    const targetChecksum = checksum(targetRows)
    const targetMaxId =
      check.maxId === undefined
        ? undefined
        : targetRows.reduce((max, row) => Math.max(max, Number(row.id ?? 0)), 0)

    const countOk = sourceCount === targetCount
    const maxIdOk = check.maxId === undefined || targetMaxId === check.maxId
    const checksumOk = sourceChecksum === targetChecksum

    if (countOk && maxIdOk && checksumOk) {
      console.log(
        `[PASS] ${check.table}: count=${targetCount}` +
          (check.maxId === undefined ? '' : ` maxId=${targetMaxId}`) +
          ` sha256=${targetChecksum.slice(0, 16)}…`,
      )
    } else {
      const detail =
        `${check.table}: count source=${sourceCount} target=${targetCount}` +
        (check.maxId === undefined
          ? ''
          : ` maxId source=${check.maxId} target=${targetMaxId}`) +
        ` checksum source=${sourceChecksum.slice(0, 16)} target=${targetChecksum.slice(0, 16)}`
      errors.push(detail)
      console.log(`[FAIL] ${detail}`)
    }
  }

  const fkResult = await client.query<{
    board_owner: number
    member_board: number
    member_user: number
    column_board: number
    task_column: number
  }>(
    `SELECT
       (SELECT COUNT(*)::int FROM boards b LEFT JOIN users u ON u.id = b.owner_id WHERE u.id IS NULL) AS board_owner,
       (SELECT COUNT(*)::int FROM board_members m LEFT JOIN boards b ON b.id = m.board_id WHERE b.id IS NULL) AS member_board,
       (SELECT COUNT(*)::int FROM board_members m LEFT JOIN users u ON u.id = m.user_id WHERE u.id IS NULL) AS member_user,
       (SELECT COUNT(*)::int FROM board_columns c LEFT JOIN boards b ON b.id = c.board_id WHERE b.id IS NULL) AS column_board,
       (SELECT COUNT(*)::int FROM tasks t LEFT JOIN board_columns c ON c.id = t.column_id WHERE c.id IS NULL) AS task_column`,
  )
  const fk = fkResult.rows[0]
  const fkViolations =
    fk.board_owner +
    fk.member_board +
    fk.member_user +
    fk.column_board +
    fk.task_column
  if (fkViolations === 0) {
    console.log('[PASS] foreign keys: no orphan rows')
  } else {
    errors.push(`foreign key violations: ${JSON.stringify(fk)}`)
    console.log(`[FAIL] foreign key violations: ${JSON.stringify(fk)}`)
  }

  const caseUser = data.users.find((user) => /[a-zA-Z]/.test(user.username))
  if (caseUser) {
    const alternate =
      caseUser.username.toUpperCase() === caseUser.username
        ? caseUser.username.toLowerCase()
        : caseUser.username.toUpperCase()

    const selected = await client.query<{ id: number }>(
      `SELECT id FROM users WHERE username = $1`,
      [alternate],
    )
    if (selected.rows.length === 1 && selected.rows[0].id === caseUser.id) {
      console.log(
        `[PASS] case-insensitive select: ${caseUser.username} matched as ${alternate}`,
      )
    } else {
      errors.push(
        `case-insensitive select failed for ${caseUser.username} as ${alternate}`,
      )
      console.log(
        `[FAIL] case-insensitive select for ${caseUser.username} as ${alternate}`,
      )
    }

    await client.query('SAVEPOINT verify_username_unique')
    let uniqueViolationCode = ''
    try {
      await client.query(
        `INSERT INTO users (id, username, password, full_name, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [-1, alternate, 'verify', 'verify', '1970-01-01T00:00:00.000Z'],
      )
    } catch (error) {
      uniqueViolationCode = (error as { code?: string }).code ?? ''
    }
    await client.query('ROLLBACK TO SAVEPOINT verify_username_unique')
    await client.query('RELEASE SAVEPOINT verify_username_unique')

    if (uniqueViolationCode === '23505') {
      console.log(
        `[PASS] case-insensitive unique: duplicate ${alternate} rejected with 23505`,
      )
    } else {
      errors.push(
        `case-insensitive unique failed for ${alternate} (code=${uniqueViolationCode || 'none'})`,
      )
      console.log(
        `[FAIL] case-insensitive unique for ${alternate} (code=${uniqueViolationCode || 'none'})`,
      )
    }
  } else {
    console.log('[OK] no alphabetic username; skipped case-insensitive checks')
  }

  if (errors.length > 0) {
    throw new Error(
      `Verification failed (${errors.length} issue(s)):\n${errors.join('\n')}`,
    )
  }
}

async function verifySequences(
  client: Client,
  data: SourceData,
): Promise<void> {
  const tables: { table: keyof SourceData; maxId: number }[] = [
    {
      table: 'users',
      maxId: data.users.reduce((max, row) => Math.max(max, row.id), 0),
    },
    {
      table: 'boards',
      maxId: data.boards.reduce((max, row) => Math.max(max, row.id), 0),
    },
    {
      table: 'board_columns',
      maxId: data.board_columns.reduce((max, row) => Math.max(max, row.id), 0),
    },
    {
      table: 'tasks',
      maxId: data.tasks.reduce((max, row) => Math.max(max, row.id), 0),
    },
  ]

  for (const { table, maxId } of tables) {
    const seqResult = await client.query<{ seq: string | null }>(
      `SELECT pg_get_serial_sequence('${table}', 'id') AS seq`,
    )
    const sequence = seqResult.rows[0]?.seq
    if (!sequence) {
      throw new Error(`No sequence found for ${table}.id`)
    }

    const stateResult = await client.query<{
      last_value: string
      is_called: boolean
    }>(`SELECT last_value, is_called FROM ${sequence}`)
    const state = stateResult.rows[0]
    const nextValue = Number(state.last_value) + (state.is_called ? 1 : 0)

    if (!(nextValue > maxId)) {
      throw new Error(
        `Sequence ${sequence} next value ${nextValue} is not greater than MAX(id)=${maxId}`,
      )
    }

    console.log(`[PASS] sequence ${table}: next=${nextValue} > maxId=${maxId}`)
  }
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2))
  const isProduction = process.env.NODE_ENV === 'production'

  if (isProduction && !options.confirmProduction) {
    throw new Error(
      'NODE_ENV=production requires --confirm-production before touching the production database.',
    )
  }

  const sourceArg = options.sourcePath ?? process.env.SQLITE_SOURCE_PATH
  if (!sourceArg) {
    printUsage()
    throw new Error(
      'SQLite source path is required via --source or SQLITE_SOURCE_PATH (no implicit prod default).',
    )
  }

  const sourcePath = resolve(sourceArg)
  if (!existsSync(sourcePath) || !statSync(sourcePath).isFile()) {
    throw new Error(`SQLite source file not found: ${sourcePath}`)
  }

  const clientConfig = createClientConfig()
  console.log('=== SQLite -> PostgreSQL migration ===')
  console.log('Mode:', options.verifyOnly ? 'verify-only' : 'copy + verify')
  console.log('Source:', sourcePath)
  console.log(
    'Target:',
    `${clientConfig.host}:${clientConfig.port}/${clientConfig.database} (user=${clientConfig.user})`,
  )

  const sourceStartedAt = Date.now()
  const sqlite = openSqliteSource(sourcePath)
  let data: SourceData
  try {
    data = readSourceData(sqlite)
  } finally {
    sqlite.close()
  }
  console.log(
    `Source read: users=${data.users.length} boards=${data.boards.length} board_members=${data.board_members.length} board_columns=${data.board_columns.length} tasks=${data.tasks.length} (${Date.now() - sourceStartedAt}ms)`,
  )

  const client = new Client(clientConfig)
  await client.connect()

  try {
    await assertMigrationsApplied(client)

    if (options.verifyOnly) {
      await client.query('BEGIN')
      try {
        await verifyData(client, data)
        await verifySequences(client, data)
      } finally {
        await client.query('ROLLBACK')
      }
      console.log('[PASS] verify-only completed (no changes made)')
      return
    }

    await assertTargetEmptyOrAllowed(client, options.truncateTarget)

    const startedAt = Date.now()
    await client.query('BEGIN')
    try {
      if (options.truncateTarget) {
        await client.query(
          `TRUNCATE TABLE tasks, board_columns, board_members, boards, users, health_checks RESTART IDENTITY CASCADE`,
        )
      }

      await insertSourceData(client, data)
      await verifyData(client, data)
      await resetSequences(client)
      await verifySequences(client, data)
      await client.query('COMMIT')
      console.log(
        `[PASS] copy + verify completed in ${Date.now() - startedAt}ms`,
      )
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    }
  } finally {
    await client.end()
  }
}

void main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`[FAIL] ${message}`)
  process.exitCode = 1
})
