import { NestFactory } from '@nestjs/core'
import { RedisIoAdapter } from './redis/redis-io.adapter'
import { AppModule } from './app.module'
import { ConfigService } from '@nestjs/config'
import { ValidationPipe } from '@nestjs/common'

import { validateRuntimeEnvironment } from './config/env'

async function bootstrap() {
  validateRuntimeEnvironment()

  const app = await NestFactory.create(AppModule)

  const configService = app.get(ConfigService)

  app.enableCors({
    origin: configService.get<string>(
      'FRONTEND_ORIGIN',
      'http://localhost:3000',
    ),
  })

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )

  const redisAdapter = new RedisIoAdapter(app)
  await redisAdapter.connectToRedis()
  app.useWebSocketAdapter(redisAdapter)

  // Enable graceful shutdown
  app.enableShutdownHooks()

  const port = Number(configService.get<string>('PORT') ?? 3001)

  await app.listen(port)
}

void bootstrap()
