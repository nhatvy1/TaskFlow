import { DataSource } from 'typeorm'
import { entities } from '../data-source'
import { InitialSchema1700000000000 } from './1700000000000-InitialSchema'

function createDataSource(): DataSource {
  return new DataSource({
    type: 'better-sqlite3',
    database: ':memory:',
    entities,
    migrations: [InitialSchema1700000000000],
    synchronize: false,
  })
}

describe('InitialSchema migration', () => {
  it('creates the full schema and is idempotent', async () => {
    const dataSource = createDataSource()
    await dataSource.initialize()

    try {
      const firstRun = await dataSource.runMigrations()
      expect(firstRun).toHaveLength(1)

      const secondRun = await dataSource.runMigrations()
      expect(secondRun).toHaveLength(0)

      const tables = await dataSource.query<{ name: string }[]>(
        "SELECT name FROM sqlite_master WHERE type = 'table'",
      )
      expect(tables.map((table) => table.name)).toEqual(
        expect.arrayContaining([
          'users',
          'boards',
          'board_members',
          'board_columns',
          'tasks',
        ]),
      )

      const indexes = await dataSource.query<{ name: string }[]>(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%'",
      )
      expect(indexes.map((index) => index.name)).toEqual(
        expect.arrayContaining([
          'idx_board_members_user',
          'idx_boards_owner',
          'idx_board_columns_board',
          'idx_tasks_column',
        ]),
      )
    } finally {
      await dataSource.destroy()
    }
  })

  it('keeps existing rows when the tables already exist', async () => {
    const dataSource = createDataSource()
    await dataSource.initialize()

    try {
      await dataSource.query(`
        CREATE TABLE users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password TEXT NOT NULL,
          full_name TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `)
      await dataSource.query(
        `INSERT INTO users (username, password, full_name)
         VALUES ('legacy', 'hash', 'Legacy User')`,
      )

      const applied = await dataSource.runMigrations()
      expect(applied).toHaveLength(1)

      const rows = await dataSource.query<{ username: string }[]>(
        'SELECT username FROM users',
      )
      expect(rows).toEqual([{ username: 'legacy' }])
    } finally {
      await dataSource.destroy()
    }
  })
})
