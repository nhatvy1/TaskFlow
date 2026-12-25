import { Controller, Get, Header, HttpStatus, Res } from '@nestjs/common'
import type { Response } from 'express'
import { HealthService } from './health.service'
import type { LivenessStatus, ReadinessStatus } from './health.service'

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  healthCheck(
    @Res({ passthrough: true }) response: Response,
  ): Promise<ReadinessStatus> {
    return this.checkReadiness(response)
  }

  @Get('live')
  @Header('Cache-Control', 'no-store')
  live(): LivenessStatus {
    return this.healthService.live()
  }

  @Get('ready')
  @Header('Cache-Control', 'no-store')
  ready(
    @Res({ passthrough: true }) response: Response,
  ): Promise<ReadinessStatus> {
    return this.checkReadiness(response)
  }

  private async checkReadiness(response: Response): Promise<ReadinessStatus> {
    const result = await this.healthService.check()

    response.status(
      result.status === 'UP' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE,
    )

    return result
  }
}
