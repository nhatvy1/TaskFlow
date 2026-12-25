import { DataSource } from 'typeorm'
import { databaseOptions, entities } from '../../src/database/data-source'
import { InitialSchema1700000000000 } from '../../src/database/migrations/1700000000000-InitialSchema'
import { CreateTableHealthCheck1793725003657 } from '../../src/database/migrations/1793725003657-CreateTableHealthCheck'
import { ConvertPositionsToFractionalIndexing1798156800000 } from '../../src/database/migrations/1798156800000-ConvertPositionsToFractionalIndexing'

function assertTestDatabase(): void {
  const options = databaseOptions()
  if (options.type !== 'postgres') {
    throw new Error('Expected postgres data source options')
  }
  const database = String(options.database ?? '')
  if (database !== 'taskflow_test' && !database.endsWith('_test')) {
    throw new Error(
      `Refusing to run destructive test setup on database "${database}"`,
    )
  }
}

export async function prepareTestDatabase(): Promise<void> {
  assertTestDatabase()

  const options = databaseOptions()
  if (options.type !== 'postgres') {
    throw new Error('Expected postgres data source options')
  }

  const dataSource = new DataSource({
    ...options,
    entities,
    migrations: [
      InitialSchema1700000000000,
      CreateTableHealthCheck1793725003657,
      ConvertPositionsToFractionalIndexing1798156800000,
    ],
    migrationsRun: false,
  })

  await dataSource.initialize()
  try {
    const tables = await dataSource.query<{ tablename: string }[]>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
    )
    for (const { tablename } of tables) {
      await dataSource.query(`DROP TABLE IF EXISTS "${tablename}" CASCADE`)
    }
    await dataSource.runMigrations()
  } finally {
    await dataSource.destroy()
  }
}

export async function truncateAllTables(dataSource: DataSource): Promise<void> {
  await dataSource.query(
    `TRUNCATE TABLE tasks, board_columns, board_members, boards, users, health_checks RESTART IDENTITY CASCADE`,
  )
}
