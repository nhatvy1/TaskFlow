import { Controller, Get } from '@nestjs/common'
import { HealthService, HealthStatus } from './health.service'

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  healthCheck(): Promise<HealthStatus> {
    return this.healthService.check()
  }

  @Get('slow')
  async slowHealthCheck() {
    const workerPid = process.pid
    console.log(`[Worker ${workerPid}] Nhận request, đang xử lý...`)

    // Giả lập tác vụ nặng mất 2 giây
    await new Promise((resolve) => setTimeout(resolve, 5000))
    return { status: 'UP', timestamp: Date.now(), workerPid }
  }
}
