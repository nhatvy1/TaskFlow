import { DataSource } from 'typeorm'
import { databaseOptions, entities } from '../data-source'
import { InitialSchema1700000000000 } from './1700000000000-InitialSchema'
import { CreateTableHealthCheck1793725003657 } from './1793725003657-CreateTableHealthCheck'

function createDataSource(): DataSource {
  const options = databaseOptions()

  if (options.type !== 'postgres') {
    throw new Error('Expected postgres data source options')
  }

  const database = String(options.database ?? '')
  if (database !== 'taskflow_test' && !database.endsWith('_test')) {
    throw new Error(
      `Refusing to run destructive migration tests on database "${database}"`,
    )
  }

  return new DataSource({
    ...options,
    entities,
    migrations: [
      InitialSchema1700000000000,
      CreateTableHealthCheck1793725003657,
    ],
    migrationsRun: false,
  })
}

async function cleanDatabase(dataSource: DataSource): Promise<void> {
  const tables = await dataSource.query<{ tablename: string }[]>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
  )

  for (const { tablename } of tables) {
    await dataSource.query(`DROP TABLE IF EXISTS "${tablename}" CASCADE`)
  }
}

function errorCode(error: unknown): string | undefined {
  const candidate = error as {
    code?: string
    driverError?: { code?: string }
  }
  return candidate.driverError?.code ?? candidate.code
}

describe('InitialSchema migration (PostgreSQL)', () => {
  let dataSource: DataSource

  beforeEach(async () => {
    dataSource = createDataSource()
    await dataSource.initialize()
    await cleanDatabase(dataSource)
  })

  afterEach(async () => {
    if (dataSource.isInitialized) {
      await dataSource.destroy()
    }
  })

  it('creates the full schema and is idempotent', async () => {
    const firstRun = await dataSource.runMigrations()
    expect(firstRun).toHaveLength(2)

    const secondRun = await dataSource.runMigrations()
    expect(secondRun).toHaveLength(0)

    const tables = await dataSource.query<{ table_name: string }[]>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
    )
    expect(tables.map((table) => table.table_name)).toEqual(
      expect.arrayContaining([
        'users',
        'boards',
        'board_members',
        'board_columns',
        'tasks',
        'health_checks',
      ]),
    )

    const indexes = await dataSource.query<{ indexname: string }[]>(
      `SELECT indexname FROM pg_indexes
       WHERE schemaname = 'public' AND indexname LIKE 'idx_%'`,
    )
    expect(indexes.map((index) => index.indexname)).toEqual(
      expect.arrayContaining([
        'idx_board_members_user',
        'idx_boards_owner',
        'idx_board_columns_board',
        'idx_tasks_column',
      ]),
    )

    const usernameColumn = await dataSource.query<
      { data_type: string; udt_name: string }[]
    >(
      `SELECT data_type, udt_name FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'users'
         AND column_name = 'username'`,
    )
    expect(usernameColumn).toEqual([
      { data_type: 'USER-DEFINED', udt_name: 'citext' },
    ])

    const healthColumns = await dataSource.query<{ column_name: string }[]>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'health_checks'`,
    )
    expect(healthColumns.map((c) => c.column_name)).toEqual(
      expect.arrayContaining(['id', 'status', 'environment', 'checked_at']),
    )
    expect(healthColumns.map((c) => c.column_name)).not.toContain('demo')
  })

  it('enforces case-insensitive unique username', async () => {
    await dataSource.runMigrations()

    await dataSource.query(
      `INSERT INTO users (username, password, full_name, created_at)
       VALUES ($1, $2, $3, $4)`,
      ['Alice', 'hash', 'Alice Nguyen', new Date().toISOString()],
    )

    const found = await dataSource.query<{ id: number; username: string }[]>(
      `SELECT id, username FROM users WHERE username = $1`,
      ['alice'],
    )
    expect(found).toHaveLength(1)

    let caught: unknown
    try {
      await dataSource.query(
        `INSERT INTO users (username, password, full_name, created_at)
         VALUES ($1, $2, $3, $4)`,
        ['ALICE', 'hash', 'Duplicate Alice', new Date().toISOString()],
      )
    } catch (error) {
      caught = error
    }

    expect(errorCode(caught)).toBe('23505')
  })

  it('cascades deletes through board children and tasks', async () => {
    await dataSource.runMigrations()
    const now = new Date().toISOString()

    const [{ id: userId }] = await dataSource.query<{ id: number }[]>(
      `INSERT INTO users (username, password, full_name, created_at)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['owner', 'hash', 'Owner', now],
    )
    const [{ id: boardId }] = await dataSource.query<{ id: number }[]>(
      `INSERT INTO boards (name, owner_id, columns_version, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      ['Board', userId, 1, now, now],
    )
    await dataSource.query(
      `INSERT INTO board_members (board_id, user_id, role, joined_at)
       VALUES ($1, $2, $3, $4)`,
      [boardId, userId, 'owner', now],
    )
    const [{ id: columnId }] = await dataSource.query<{ id: number }[]>(
      `INSERT INTO board_columns (board_id, title, position, created_at)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [boardId, 'Todo', 0, now],
    )
    await dataSource.query(
      `INSERT INTO tasks (column_id, title, description, position, version, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [columnId, 'Task', null, 0, 1, now, now],
    )

    await dataSource.query(`DELETE FROM users WHERE id = $1`, [userId])

    const counts = await dataSource.query<
      { boards: number; members: number; columns: number; tasks: number }[]
    >(
      `SELECT
         (SELECT COUNT(*)::int FROM boards) AS boards,
         (SELECT COUNT(*)::int FROM board_members) AS members,
         (SELECT COUNT(*)::int FROM board_columns) AS columns,
         (SELECT COUNT(*)::int FROM tasks) AS tasks`,
    )
    expect(counts).toEqual([{ boards: 0, members: 0, columns: 0, tasks: 0 }])
  })
})
