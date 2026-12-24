import { Injectable } from '@nestjs/common'
import { DataSource, Repository } from 'typeorm'
import { HealthCheckEntity } from './health-check.entity'

export interface HealthStatus {
  status: string
  timestamp: number
  environment: string
  checkedAt: string
}

@Injectable()
export class HealthService {
  private readonly healthChecks: Repository<HealthCheckEntity>

  constructor(dataSource: DataSource) {
    this.healthChecks = dataSource.getRepository(HealthCheckEntity)
  }

  add(a: number, b: number): number {
    return a + b
  }

  async check(): Promise<HealthStatus> {
    const environment = process.env.NODE_ENV ?? 'development'
    const [existing] = await this.healthChecks.find({
      order: { id: 'DESC' },
      take: 1,
    })

    let record = existing
    if (record) {
      record.status = 'UP'
      record.environment = environment
    } else {
      record = this.healthChecks.create({
        status: 'UP',
        environment,
        checkedAt: new Date().toISOString(),
      })
    }

    record = await this.healthChecks.save(record)

    return {
      status: record.status,
      timestamp: Date.now(),
      environment: record.environment,
      checkedAt: record.checkedAt,
    }
  }
}
