import './config/env'
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { AuthModule } from './auth/auth.module'
import { BoardsModule } from './boards/boards.module'
import { DatabaseModule } from './database/database.module'
import { UsersModule } from './users/users.module'
import { HealthModule } from './health/health.module'
import { ScheduleModule } from '@nestjs/schedule'
import { ChatModule } from './chat/chat.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      envFilePath: [`.env.${process.env.NODE_ENV}`],
    }),
    ScheduleModule.forRoot(),
    HealthModule,
    DatabaseModule,
    UsersModule,
    AuthModule,
    BoardsModule,
    ChatModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
