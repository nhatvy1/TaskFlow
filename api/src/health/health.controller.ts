import { Controller, Get } from '@nestjs/common'
import { HealthService, HealthStatus } from './health.service'

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  healthCheck(): Promise<HealthStatus> {
    return this.healthService.check()
  }
}
