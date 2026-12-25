import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { UsersModule } from '../users/users.module'
import { BoardAccessService } from './shared/board-access.service'
import { BoardColumnEntity } from './entities/board-column.entity'
import { BoardMemberEntity } from './entities/board-member.entity'
import { BoardEntity } from './entities/board.entity'
import { TaskEntity } from './entities/task.entity'
import { BoardsController } from './boards/boards.controller'
import { BoardsService } from './boards/boards.service'
import { ColumnsController } from './columns/columns.controller'
import { ColumnsService } from './columns/columns.service'
import { RealtimeGateway } from './realtime/realtime.gateway'
import { TasksController } from './tasks/tasks.controller'
import { TasksService } from './tasks/tasks.service'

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
