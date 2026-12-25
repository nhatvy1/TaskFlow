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
import type {
  BoardTask,
  MoveTaskResult,
  TaskPositionUpdate,
} from '../shared/board.types'
import {
  initialPositions,
  needsRebalance,
  positionBetween,
  temporaryPosition,
} from '../shared/position'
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

export type { MoveTaskResult } from '../shared/board.types'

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

    const created = await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, column.boardId)
      await this.boardAccess.assertMember(column.boardId, userId, manager)

      const currentColumn = await manager
        .getRepository(BoardColumnEntity)
        .findOne({ where: { id: columnId } })

      if (!currentColumn) {
        throw new NotFoundException('Column not found')
      }

      const now = new Date().toISOString()
      const repository = manager.getRepository(TaskEntity)
      const lastTask = await repository.findOne({
        where: { columnId },
        order: { position: 'DESC', id: 'DESC' },
      })
      let position = positionBetween(lastTask?.position ?? null, null)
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

      let reindexed: TaskPositionUpdate[] = []

      if (needsRebalance(position)) {
        reindexed = await this.rebalanceTasksColumn(columnId, manager)
        const refreshed = reindexed.find((item) => item.id === result.id)

        if (refreshed) {
          position = refreshed.position
        }
      }

      await this.touch(column.boardId, manager)

      const task: BoardTask = {
        id: result.id,
        columnId: result.columnId,
        title: result.title,
        description: result.description,
        position,
        version: result.version,
        createdAt: result.createdAt,
        updatedAt: result.updatedAt,
      }

      return { task, reindexed }
    })

    this.realtime.emitToBoard(column.boardId, 'task:created', created.task)

    if (created.reindexed.length > 0) {
      this.realtime.emitToBoard(column.boardId, 'tasks:reindexed', {
        columnId,
        positions: created.reindexed,
      })
    }

    return created.task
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

      const targetTasks = (
        await taskRepository.find({
          where: { columnId: toColumnId },
          order: { position: 'ASC', id: 'ASC' },
          select: { id: true, position: true },
        })
      ).filter((task) => task.id !== taskId)
      const index = Math.max(0, Math.min(dto.toIndex, targetTasks.length))
      const previous = index > 0 ? targetTasks[index - 1].position : null
      const next =
        index < targetTasks.length ? targetTasks[index].position : null
      const position = positionBetween(previous, next)

      const update = await taskRepository
        .createQueryBuilder()
        .update()
        .set({
          columnId: toColumnId,
          position,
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

      let reindexed: TaskPositionUpdate[] = []

      if (needsRebalance(position)) {
        reindexed = await this.rebalanceTasksColumn(toColumnId, manager)
      }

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
        reindexed,
      }

      return moved
    })

    this.realtime.emitToBoard(context.boardId, 'task:moved', result)

    if (result.reindexed.length > 0) {
      this.realtime.emitToBoard(context.boardId, 'tasks:reindexed', {
        columnId: result.toColumnId,
        positions: result.reindexed,
      })
    }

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

  private async rebalanceTasksColumn(
    columnId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<TaskPositionUpdate[]> {
    const repository = manager.getRepository(TaskEntity)
    const tasks = await repository.find({
      where: { columnId },
      order: { position: 'ASC', id: 'ASC' },
      select: { id: true },
    })
    const positions = initialPositions(tasks.length)
    const reindexed: TaskPositionUpdate[] = []

    for (const [index, task] of tasks.entries()) {
      const position = positions[index]
      await repository.update(
        { id: task.id },
        { position: temporaryPosition(task.id) },
      )
      reindexed.push({ id: task.id, position })
    }

    for (const item of reindexed) {
      await repository.update({ id: item.id }, { position: item.position })
    }

    return reindexed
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
