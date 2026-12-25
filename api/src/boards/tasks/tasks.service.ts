import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { DataSource, EntityManager, Repository } from 'typeorm'
import { BoardAccessService } from '../shared/board-access.service'
import { lockBoard } from '../shared/board-lock'
import { BoardColumnEntity } from '../entities/board-column.entity'
import { BoardEntity } from '../entities/board.entity'
import type { BoardTask } from '../shared/board.types'
import type { CreateTaskDto } from './dto/create-task.dto'
import type { MoveTaskDto } from './dto/move-task.dto'
import type { UpdateTaskDto } from './dto/update-task.dto'
import { RealtimeGateway } from '../realtime/realtime.gateway'
import { TaskEntity } from '../entities/task.entity'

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

    const task = await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, column.boardId)
      await this.boardAccess.assertMember(column.boardId, userId, manager)

      const currentColumn = await manager
        .getRepository(BoardColumnEntity)
        .findOne({ where: { id: columnId } })

      if (!currentColumn) {
        throw new NotFoundException('Column not found')
      }

      const now = new Date().toISOString()
      const position = await this.nextPosition(columnId, manager)
      const repository = manager.getRepository(TaskEntity)
      const result = await repository.save(
        repository.create({
          columnId,
          title: dto.title,
          description: dto.description ?? null,
          position,
          version: 1,
          createdAt: now,
          updatedAt: now,
        }),
      )

      await this.touch(column.boardId, manager)

      const created: BoardTask = {
        id: result.id,
        columnId: result.columnId,
        title: result.title,
        description: result.description,
        position: result.position,
        version: result.version,
        createdAt: result.createdAt,
        updatedAt: result.updatedAt,
      }

      return created
    })

    this.realtime.emitToBoard(column.boardId, 'task:created', task)

    return task
  }

  async update(
    taskId: number,
    userId: number,
    dto: UpdateTaskDto,
  ): Promise<BoardTask> {
    const context = await this.findContext(taskId)

    const task = await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, context.boardId)
      await this.boardAccess.assertMember(context.boardId, userId, manager)

      const repository = manager.getRepository(TaskEntity)
      const current = await repository.findOne({ where: { id: taskId } })

      if (!current) {
        throw new NotFoundException('Task not found')
      }

      const title = dto.title ?? current.title
      const description =
        dto.description === undefined ? current.description : dto.description
      const now = new Date().toISOString()

      await repository
        .createQueryBuilder()
        .update()
        .set({
          title,
          description,
          version: () => 'version + 1',
          updatedAt: now,
        })
        .where('id = :taskId', { taskId })
        .execute()

      await this.touch(context.boardId, manager)

      const updated = await repository.findOne({ where: { id: taskId } })

      if (!updated) {
        throw new NotFoundException('Task not found')
      }

      const result: BoardTask = {
        id: updated.id,
        columnId: updated.columnId,
        title: updated.title,
        description: updated.description,
        position: updated.position,
        version: updated.version,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      }

      return result
    })

    this.realtime.emitToBoard(context.boardId, 'task:updated', task)

    return task
  }

  async remove(taskId: number, userId: number): Promise<{ taskId: number }> {
    const context = await this.findContext(taskId)

    const deletedColumnId = await this.dataSource.transaction(
      async (manager) => {
        await lockBoard(manager, context.boardId)
        await this.boardAccess.assertMember(context.boardId, userId, manager)

        const repository = manager.getRepository(TaskEntity)
        const task = await repository.findOne({ where: { id: taskId } })

        if (!task) {
          throw new NotFoundException('Task not found')
        }

        await repository.delete(taskId)
        await this.setPositions(
          await this.findTaskIds(task.columnId, manager),
          manager,
        )
        await this.touch(context.boardId, manager)

        return task.columnId
      },
    )

    this.realtime.emitToBoard(context.boardId, 'task:deleted', {
      taskId,
      columnId: deletedColumnId,
    })

    return { taskId }
  }

  async move(
    taskId: number,
    userId: number,
    dto: MoveTaskDto,
  ): Promise<MoveTaskResult> {
    const context = await this.findContext(taskId)

    const result = await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, context.boardId)
      await this.boardAccess.assertMember(context.boardId, userId, manager)

      const taskRepository = manager.getRepository(TaskEntity)
      const currentTask = await taskRepository.findOne({
        where: { id: taskId },
      })

      if (!currentTask) {
        throw new NotFoundException('Task not found')
      }

      const target = await manager
        .getRepository(BoardColumnEntity)
        .findOne({ where: { id: dto.toColumnId } })

      if (!target) {
        throw new NotFoundException('Column not found')
      }

      if (target.boardId !== context.boardId) {
        throw new BadRequestException(
          'Target column must belong to the same board',
        )
      }

      const fromColumnId = currentTask.columnId
      const toColumnId = target.id

      const targetIds = (await this.findTaskIds(target.id, manager)).filter(
        (id) => id !== taskId,
      )
      const index = Math.max(0, Math.min(dto.toIndex, targetIds.length))
      targetIds.splice(index, 0, taskId)

      if (fromColumnId !== target.id) {
        const sourceIds = (
          await this.findTaskIds(fromColumnId, manager)
        ).filter((id) => id !== taskId)
        await this.setPositions(sourceIds, manager)
      }

      const update = await taskRepository
        .createQueryBuilder()
        .update()
        .set({
          columnId: target.id,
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
      await this.touch(context.boardId, manager)

      const updated = await taskRepository.findOne({ where: { id: taskId } })

      if (!updated) {
        throw new NotFoundException('Task not found')
      }

      const task: BoardTask = {
        id: updated.id,
        columnId: updated.columnId,
        title: updated.title,
        description: updated.description,
        position: updated.position,
        version: updated.version,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      }

      const sourceTaskIds =
        fromColumnId === toColumnId
          ? []
          : await this.findTaskIds(fromColumnId, manager)
      const targetTaskIds = await this.findTaskIds(toColumnId, manager)

      const moved: MoveTaskResult = {
        task,
        fromColumnId,
        toColumnId,
        sourceTaskIds,
        targetTaskIds,
      }

      return moved
    })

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

  private async nextPosition(
    columnId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<number> {
    const row = await manager
      .getRepository(TaskEntity)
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

  private async touch(
    boardId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<void> {
    await manager
      .getRepository(BoardEntity)
      .update({ id: boardId }, { updatedAt: new Date().toISOString() })
  }
}
