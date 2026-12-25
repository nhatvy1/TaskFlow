import './../config/env'
import 'reflect-metadata'
import { resolve } from 'node:path'
import { DataSource, DataSourceOptions } from 'typeorm'
import { BoardColumnEntity } from '../boards/entities/board-column.entity'
import { BoardMemberEntity } from '../boards/entities/board-member.entity'
import { BoardEntity } from '../boards/entities/board.entity'
import { TaskEntity } from '../boards/entities/task.entity'
import { HealthCheckEntity } from '../health/health-check.entity'
import { UserEntity } from '../users/user.entity'

export const entities = [
  UserEntity,
  BoardEntity,
  BoardMemberEntity,
  BoardColumnEntity,
  TaskEntity,
  HealthCheckEntity,
]

export function databaseOptions(): DataSourceOptions {
  const host = process.env.DB_HOST ?? 'localhost'
  const port = Number(process.env.DB_PORT ?? 5432)
  const username = process.env.DB_USERNAME
  const password = process.env.DB_PASSWORD
  const database = process.env.DB_NAME
  const sslEnabled = process.env.DB_SSL === 'true'
  const poolMax = Number(process.env.DB_POOL_MAX ?? 10)

  console.log('[DATABASE CONFIG]', {
    type: 'postgres',
    host,
    port,
    username,
    database,
    ssl: sslEnabled,
    poolMax,
  })

  return {
    type: 'postgres',
    host,
    port,
    username,
    password,
    database,
    ssl: sslEnabled ? { rejectUnauthorized: false } : false,
    entities,
    migrations: [resolve(__dirname, 'migrations/[0-9]*{.ts,.js}')],
    synchronize: false,
    logging: process.env.DB_LOGGING === 'true',
    extra: { max: poolMax },
  }
}

export const AppDataSource = new DataSource(databaseOptions())
