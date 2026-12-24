import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { DataSource, EntityManager, Repository } from 'typeorm'
import { BoardAccessService } from './board-access.service'
import { BoardColumnEntity } from './board-column.entity'
import { BoardEntity } from './board.entity'
import type { BoardTask } from './board.types'
import type { CreateTaskDto } from './dto/create-task.dto'
import type { MoveTaskDto } from './dto/move-task.dto'
import type { UpdateTaskDto } from './dto/update-task.dto'
import { RealtimeGateway } from './realtime.gateway'
import { TaskEntity } from './task.entity'

interface TaskContext {
  id: number
  columnId: number
  boardId: number
}

interface ColumnContext {
  id: number
  boardId: number
}

export interface MoveTaskResult {
  task: BoardTask
  fromColumnId: number
  toColumnId: number
  sourceTaskIds: number[]
  targetTaskIds: number[]
}

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(TaskEntity)
    private readonly tasks: Repository<TaskEntity>,
    @InjectRepository(BoardColumnEntity)
    private readonly columns: Repository<BoardColumnEntity>,
    @InjectRepository(BoardEntity)
    private readonly boards: Repository<BoardEntity>,
    private readonly dataSource: DataSource,
    private readonly boardAccess: BoardAccessService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async create(
    columnId: number,
    userId: number,
    dto: CreateTaskDto,
  ): Promise<BoardTask> {
    const column = await this.findColumn(columnId)
    await this.boardAccess.assertMember(column.boardId, userId)

    const now = new Date().toISOString()
    const position = await this.nextPosition(columnId)

    const result = await this.tasks.save(
      this.tasks.create({
        columnId,
        title: dto.title,
        description: dto.description ?? null,
        position,
        version: 1,
        createdAt: now,
        updatedAt: now,
      }),
    )

    await this.touch(column.boardId)

    const task = await this.findOne(result.id)
    this.realtime.emitToBoard(column.boardId, 'task:created', task)

    return task
  }

  async update(
    taskId: number,
    userId: number,
    dto: UpdateTaskDto,
  ): Promise<BoardTask> {
    const context = await this.findContext(taskId)
    await this.boardAccess.assertMember(context.boardId, userId)

    const current = await this.findOne(taskId)
    const title = dto.title ?? current.title
    const description =
      dto.description === undefined ? current.description : dto.description

    await this.tasks
      .createQueryBuilder()
      .update()
      .set({
        title,
        description,
        version: () => 'version + 1',
        updatedAt: new Date().toISOString(),
      })
      .where('id = :taskId', { taskId })
      .execute()

    await this.touch(context.boardId)

    const task = await this.findOne(taskId)
    this.realtime.emitToBoard(context.boardId, 'task:updated', task)

    return task
  }

  async remove(taskId: number, userId: number): Promise<{ taskId: number }> {
    const context = await this.findContext(taskId)
    await this.boardAccess.assertMember(context.boardId, userId)

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(TaskEntity).delete(taskId)
      await this.setPositions(
        await this.findTaskIds(context.columnId, manager),
        manager,
      )
    })

    await this.touch(context.boardId)
    this.realtime.emitToBoard(context.boardId, 'task:deleted', {
      taskId,
      columnId: context.columnId,
    })

    return { taskId }
  }

  async move(
    taskId: number,
    userId: number,
    dto: MoveTaskDto,
  ): Promise<MoveTaskResult> {
    const context = await this.findContext(taskId)
    await this.boardAccess.assertMember(context.boardId, userId)

    const targetColumn = await this.findColumn(dto.toColumnId)

    if (targetColumn.boardId !== context.boardId) {
      throw new BadRequestException(
        'Target column must belong to the same board',
      )
    }

    const fromColumnId = context.columnId
    const toColumnId = targetColumn.id

    await this.dataSource.transaction(async (manager) => {
      const targetIds = (await this.findTaskIds(toColumnId, manager)).filter(
        (id) => id !== taskId,
      )
      const index = Math.max(0, Math.min(dto.toIndex, targetIds.length))
      targetIds.splice(index, 0, taskId)

      if (fromColumnId !== toColumnId) {
        const sourceIds = (
          await this.findTaskIds(fromColumnId, manager)
        ).filter((id) => id !== taskId)
        await this.setPositions(sourceIds, manager)
      }

      const update = await manager
        .getRepository(TaskEntity)
        .createQueryBuilder()
        .update()
        .set({
          columnId: toColumnId,
          position: index,
          version: () => 'version + 1',
          updatedAt: new Date().toISOString(),
        })
        .where('id = :taskId AND version = :expectedVersion', {
          taskId,
          expectedVersion: dto.expectedVersion,
        })
        .execute()

      if (update.affected === 0) {
        throw new ConflictException({
          code: 'TASK_VERSION_CONFLICT',
          message:
            'This task was changed by another user. The board has been refreshed.',
        })
      }

      await this.setPositions(targetIds, manager)
    })

    await this.touch(context.boardId)

    const result: MoveTaskResult = {
      task: await this.findOne(taskId),
      fromColumnId,
      toColumnId,
      sourceTaskIds:
        fromColumnId === toColumnId ? [] : await this.findTaskIds(fromColumnId),
      targetTaskIds: await this.findTaskIds(toColumnId),
    }

    this.realtime.emitToBoard(context.boardId, 'task:moved', result)

    return result
  }

  private async findContext(taskId: number): Promise<TaskContext> {
    const context = await this.tasks
      .createQueryBuilder('t')
      .innerJoin(BoardColumnEntity, 'c', 'c.id = t.column_id')
      .select('t.id', 'id')
      .addSelect('t.column_id', 'columnId')
      .addSelect('c.board_id', 'boardId')
      .where('t.id = :taskId', { taskId })
      .getRawOne<TaskContext>()

    if (!context) {
      throw new NotFoundException('Task not found')
    }

    return context
  }

  private async findColumn(columnId: number): Promise<ColumnContext> {
    const column = await this.columns.findOne({ where: { id: columnId } })

    if (!column) {
      throw new NotFoundException('Column not found')
    }

    return { id: column.id, boardId: column.boardId }
  }

  private async findOne(taskId: number): Promise<BoardTask> {
    const task = await this.tasks.findOne({ where: { id: taskId } })

    if (!task) {
      throw new NotFoundException('Task not found')
    }

    return task
  }

  private async findTaskIds(
    columnId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<number[]> {
    const tasks = await manager.getRepository(TaskEntity).find({
      where: { columnId },
      order: { position: 'ASC', id: 'ASC' },
      select: { id: true },
    })

    return tasks.map((task) => task.id)
  }

  private async nextPosition(columnId: number): Promise<number> {
    const row = await this.tasks
      .createQueryBuilder('t')
      .select('COALESCE(MAX(t.position), -1)', 'maxPosition')
      .where('t.column_id = :columnId', { columnId })
      .getRawOne<{ maxPosition: number }>()

    return Number(row?.maxPosition ?? -1) + 1
  }

  private async setPositions(
    taskIds: number[],
    manager: EntityManager = this.dataSource.manager,
  ): Promise<void> {
    const repository = manager.getRepository(TaskEntity)

    for (const [index, id] of taskIds.entries()) {
      await repository.update({ id }, { position: index })
    }
  }

  private async touch(boardId: number): Promise<void> {
    await this.boards.update(
      { id: boardId },
      { updatedAt: new Date().toISOString() },
    )
  }
}
