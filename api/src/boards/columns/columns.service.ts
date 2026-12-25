import {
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
import type { BoardColumn } from '../shared/board.types'
import type { CreateColumnDto } from './dto/create-column.dto'
import type { ReorderColumnsDto } from './dto/reorder-columns.dto'
import type { UpdateColumnDto } from './dto/update-column.dto'
import { RealtimeGateway } from '../realtime/realtime.gateway'
import { TaskEntity } from '../entities/task.entity'

interface ColumnContext {
  id: number
  boardId: number
}

@Injectable()
export class ColumnsService {
  constructor(
    @InjectRepository(BoardColumnEntity)
    private readonly columns: Repository<BoardColumnEntity>,
    @InjectRepository(TaskEntity)
    private readonly tasks: Repository<TaskEntity>,
    private readonly dataSource: DataSource,
    private readonly boardAccess: BoardAccessService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async create(
    boardId: number,
    userId: number,
    dto: CreateColumnDto,
  ): Promise<BoardColumn> {
    const column = await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, boardId)
      await this.boardAccess.assertMember(boardId, userId, manager)

      const position = await this.nextPosition(boardId, manager)
      const repository = manager.getRepository(BoardColumnEntity)
      const result = await repository.save(
        repository.create({
          boardId,
          title: dto.title,
          position,
          createdAt: new Date().toISOString(),
        }),
      )

      await this.touch(boardId, manager)

      const created: BoardColumn = {
        id: result.id,
        boardId: result.boardId,
        title: result.title,
        position: result.position,
        tasks: [],
      }

      return created
    })

    this.realtime.emitToBoard(boardId, 'column:created', column)

    return column
  }

  async update(
    columnId: number,
    userId: number,
    dto: UpdateColumnDto,
  ): Promise<BoardColumn> {
    const column = await this.findContext(columnId)

    const updated = await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, column.boardId)
      await this.boardAccess.assertMember(column.boardId, userId, manager)

      await manager
        .getRepository(BoardColumnEntity)
        .update({ id: columnId }, { title: dto.title })
      await this.touch(column.boardId, manager)

      return this.findOne(columnId, manager)
    })

    this.realtime.emitToBoard(column.boardId, 'column:updated', updated)

    return updated
  }

  async remove(
    columnId: number,
    userId: number,
  ): Promise<{ columnId: number }> {
    const column = await this.findContext(columnId)

    await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, column.boardId)
      await this.boardAccess.assertMember(column.boardId, userId, manager)

      const repository = manager.getRepository(BoardColumnEntity)
      const deletion = await repository.delete(columnId)

      if (deletion.affected === 0) {
        throw new NotFoundException('Column not found')
      }

      const remaining = await repository.find({
        where: { boardId: column.boardId },
        order: { position: 'ASC', id: 'ASC' },
        select: { id: true },
      })

      await this.setPositions(
        remaining.map((item) => item.id),
        manager,
      )
      await this.touch(column.boardId, manager)
    })

    this.realtime.emitToBoard(column.boardId, 'column:deleted', { columnId })

    return { columnId }
  }

  async reorder(
    boardId: number,
    userId: number,
    dto: ReorderColumnsDto,
  ): Promise<{ columnIds: number[]; columnsVersion: number }> {
    const result = await this.dataSource.transaction(async (manager) => {
      const board = await lockBoard(manager, boardId)
      await this.boardAccess.assertMember(boardId, userId, manager)

      if (board.columnsVersion !== dto.expectedVersion) {
        throw new ConflictException({
          code: 'COLUMN_VERSION_CONFLICT',
          message:
            'The columns were changed by another user. The board has been refreshed.',
        })
      }

      const existing = await manager.getRepository(BoardColumnEntity).find({
        where: { boardId },
        order: { position: 'ASC', id: 'ASC' },
        select: { id: true },
      })

      const existingIds = existing.map((column) => column.id)
      const uniqueIds = new Set(dto.columnIds)

      const isValid =
        dto.columnIds.length === existingIds.length &&
        uniqueIds.size === existingIds.length &&
        existingIds.every((id) => uniqueIds.has(id))

      if (!isValid) {
        throw new ConflictException({
          code: 'COLUMN_SET_CONFLICT',
          message:
            'The columns were changed by another user. The board has been refreshed.',
          columnsVersion: board.columnsVersion,
        })
      }

      const nextVersion = dto.expectedVersion + 1

      const update = await manager
        .getRepository(BoardEntity)
        .createQueryBuilder()
        .update()
        .set({
          columnsVersion: () => 'columns_version + 1',
          updatedAt: new Date().toISOString(),
        })
        .where('id = :boardId AND columns_version = :expectedVersion', {
          boardId,
          expectedVersion: dto.expectedVersion,
        })
        .execute()

      if (update.affected === 0) {
        throw new ConflictException({
          code: 'COLUMN_VERSION_CONFLICT',
          message:
            'The columns were changed by another user. The board has been refreshed.',
        })
      }

      await this.setPositions(dto.columnIds, manager)

      return { columnIds: dto.columnIds, columnsVersion: nextVersion }
    })

    this.realtime.emitToBoard(boardId, 'column:reordered', result)

    return result
  }

  private async findContext(columnId: number): Promise<ColumnContext> {
    const column = await this.columns.findOne({ where: { id: columnId } })

    if (!column) {
      throw new NotFoundException('Column not found')
    }

    return { id: column.id, boardId: column.boardId }
  }

  private async findOne(
    columnId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<BoardColumn> {
    const column = await manager
      .getRepository(BoardColumnEntity)
      .findOne({ where: { id: columnId } })

    if (!column) {
      throw new NotFoundException('Column not found')
    }

    const tasks = await manager.getRepository(TaskEntity).find({
      where: { columnId },
      order: { position: 'ASC', id: 'ASC' },
    })

    return {
      id: column.id,
      boardId: column.boardId,
      title: column.title,
      position: column.position,
      tasks: tasks,
    }
  }

  private async nextPosition(
    boardId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<number> {
    const row = await manager
      .getRepository(BoardColumnEntity)
      .createQueryBuilder('c')
      .select('COALESCE(MAX(c.position), -1)', 'maxPosition')
      .where('c.board_id = :boardId', { boardId })
      .getRawOne<{ maxPosition: number }>()

    return Number(row?.maxPosition ?? -1) + 1
  }

  private async setPositions(
    columnIds: number[],
    manager: EntityManager = this.dataSource.manager,
  ): Promise<void> {
    const repository = manager.getRepository(BoardColumnEntity)

    for (const [index, id] of columnIds.entries()) {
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
