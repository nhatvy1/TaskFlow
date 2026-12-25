import { Injectable } from '@nestjs/common'
import { createClient } from 'redis'
import { DataSource } from 'typeorm'

const HEALTH_CHECK_TIMEOUT_MS = 2_000

export type HealthStatusValue = 'UP' | 'DOWN'

export interface DependencyHealth {
  status: HealthStatusValue
  latencyMs: number
}

export interface HealthStatusBase {
  timestamp: number
  environment: string
  checkedAt: string
  uptimeSeconds: number
}

export interface LivenessStatus extends HealthStatusBase {
  status: 'UP'
}

export interface ReadinessStatus extends HealthStatusBase {
  status: HealthStatusValue
  checks: {
    postgres: DependencyHealth
    redis: DependencyHealth
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined

  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new Error('Health check timed out')),
        timeoutMs,
      )
    }),
  ]).finally(() => {
    if (timer) {
      clearTimeout(timer)
    }
  })
}

@Injectable()
export class HealthService {
  constructor(private readonly dataSource: DataSource) {}

  live(): LivenessStatus {
    const now = new Date()

    return {
      status: 'UP',
      timestamp: now.getTime(),
      environment: this.environment(),
      checkedAt: now.toISOString(),
      uptimeSeconds: Number(process.uptime().toFixed(3)),
    }
  }

  async check(): Promise<ReadinessStatus> {
    const [postgres, redis] = await Promise.all([
      this.checkPostgres(),
      this.checkRedis(),
    ])
    const now = new Date()
    const status: HealthStatusValue =
      postgres.status === 'UP' && redis.status === 'UP' ? 'UP' : 'DOWN'

    return {
      status,
      timestamp: now.getTime(),
      environment: this.environment(),
      checkedAt: now.toISOString(),
      uptimeSeconds: Number(process.uptime().toFixed(3)),
      checks: { postgres, redis },
    }
  }

  private async checkPostgres(): Promise<DependencyHealth> {
    const startedAt = Date.now()

    try {
      await withTimeout(
        this.dataSource.query('SELECT 1'),
        HEALTH_CHECK_TIMEOUT_MS,
      )
    } catch {
      return { status: 'DOWN', latencyMs: Date.now() - startedAt }
    }

    return { status: 'UP', latencyMs: Date.now() - startedAt }
  }

  private async checkRedis(): Promise<DependencyHealth> {
    const startedAt = Date.now()
    const client = createClient({
      url: process.env.REDIS_URL ?? 'redis://localhost:6379',
      socket: {
        connectTimeout: HEALTH_CHECK_TIMEOUT_MS,
        reconnectStrategy: false,
      },
    })

    client.on('error', () => undefined)

    try {
      await withTimeout(
        (async () => {
          await client.connect()
          await client.ping()
        })(),
        HEALTH_CHECK_TIMEOUT_MS,
      )
    } catch {
      return { status: 'DOWN', latencyMs: Date.now() - startedAt }
    } finally {
      client.destroy()
    }

    return { status: 'UP', latencyMs: Date.now() - startedAt }
  }

  private environment(): string {
    return process.env.NODE_ENV ?? 'development'
  }
}
