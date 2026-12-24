import './../config/env'
import 'reflect-metadata'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DataSource } from 'typeorm'
import { BoardColumnEntity } from '../boards/board-column.entity'
import { BoardMemberEntity } from '../boards/board-member.entity'
import { BoardEntity } from '../boards/board.entity'
import { TaskEntity } from '../boards/task.entity'
import { HealthCheckEntity } from '../health/health-check.entity'
import { UserEntity } from '../users/user.entity'
import path from 'node:path'

export const entities = [
  UserEntity,
  BoardEntity,
  BoardMemberEntity,
  BoardColumnEntity,
  TaskEntity,
  HealthCheckEntity,
]

console.log('=== MIGRATION DATABASE ===')
console.log('CWD:', process.cwd())
console.log('ENV:', process.env.NODE_ENV)
console.log('DATABASE_PATH:', process.env.DATABASE_PATH)
console.log('RESOLVED DATABASE:', path.resolve(process.env.DATABASE_PATH ?? ''))

export function resolveDatabasePath(): string {
  const environment = process.env.NODE_ENV ?? 'development'

  const defaultPath =
    environment === 'production'
      ? resolve(process.cwd(), 'data', 'prod', 'app.sqlite')
      : resolve(process.cwd(), 'data', 'dev', 'app.sqlite')

  const databasePath = process.env.DATABASE_PATH ?? defaultPath

  if (databasePath === ':memory:') {
    return databasePath
  }

  return resolve(databasePath)
}

export function databaseOptions() {
  const database = resolveDatabasePath()

  console.log('[DATABASE CONFIG]', {
    cwd: process.cwd(),
    nodeEnv: process.env.NODE_ENV,
    databasePath: process.env.DATABASE_PATH,
    resolvedDatabase: database,
  })

  if (database !== ':memory:') {
    mkdirSync(dirname(database), { recursive: true })
  }

  return {
    type: 'better-sqlite3' as const,
    database,
    entities,
    migrations: [resolve(__dirname, 'migrations/[0-9]*{.ts,.js}')],
    synchronize: false,
    prepareDatabase: (db: { pragma: (value: string) => unknown }): void => {
      db.pragma('journal_mode = WAL')
      db.pragma('foreign_keys = ON')
    },
  }
}
export const AppDataSource = new DataSource(databaseOptions())
