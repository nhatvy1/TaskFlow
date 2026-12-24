import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { UsersModule } from '../users/users.module'
import { BoardAccessService } from './board-access.service'
import { BoardColumnEntity } from './board-column.entity'
import { BoardMemberEntity } from './board-member.entity'
import { BoardEntity } from './board.entity'
import { TaskEntity } from './task.entity'
import { BoardsController } from './boards.controller'
import { BoardsService } from './boards.service'
import { ColumnsController } from './columns.controller'
import { ColumnsService } from './columns.service'
import { RealtimeGateway } from './realtime.gateway'
import { TasksController } from './tasks.controller'
import { TasksService } from './tasks.service'

@Module({
  imports: [
    UsersModule,
    TypeOrmModule.forFeature([
      BoardEntity,
      BoardMemberEntity,
      BoardColumnEntity,
      TaskEntity,
    ]),
  ],
  controllers: [BoardsController, ColumnsController, TasksController],
  providers: [
    BoardAccessService,
    BoardsService,
    ColumnsService,
    TasksService,
    RealtimeGateway,
  ],
})
export class BoardsModule {}
