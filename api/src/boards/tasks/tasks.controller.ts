import {
  Body,
  Controller,
  Delete,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common'
import type { AuthUser } from '../../auth/auth.types'
import { CurrentUser } from '../../auth/current-user.decorator'
import { JwtAuthGuard } from '../../auth/jwt-auth.guard'
import type { BoardTask } from '../shared/board.types'
import { CreateTaskDto } from './dto/create-task.dto'
import { MoveTaskDto } from './dto/move-task.dto'
import { UpdateTaskDto } from './dto/update-task.dto'
import type { MoveTaskResult } from './tasks.service'
import { TasksService } from './tasks.service'

@Controller()
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post('columns/:columnId/tasks')
  create(
    @CurrentUser() user: AuthUser,
    @Param('columnId', ParseIntPipe) columnId: number,
    @Body() dto: CreateTaskDto,
  ): Promise<BoardTask> {
    return this.tasksService.create(columnId, user.id, dto)
  }

  @Patch('tasks/:id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) taskId: number,
    @Body() dto: UpdateTaskDto,
  ): Promise<BoardTask> {
    return this.tasksService.update(taskId, user.id, dto)
  }

  @Delete('tasks/:id')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) taskId: number,
  ): Promise<{ taskId: number }> {
    return this.tasksService.remove(taskId, user.id)
  }

  @Post('tasks/:id/move')
  move(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) taskId: number,
    @Body() dto: MoveTaskDto,
  ): Promise<MoveTaskResult> {
    return this.tasksService.move(taskId, user.id, dto)
  }
}
