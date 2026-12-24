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
import type { BoardColumn } from './board.types'
import type { CreateColumnDto } from './dto/create-column.dto'
import type { ReorderColumnsDto } from './dto/reorder-columns.dto'
import type { UpdateColumnDto } from './dto/update-column.dto'
import { RealtimeGateway } from './realtime.gateway'
import { TaskEntity } from './task.entity'

interface ColumnContext {
  id: number
  boardId: number
}

@Injectable()
export class ColumnsService {
  constructor(
    @InjectRepository(BoardColumnEntity)
    private readonly columns: Repository<BoardColumnEntity>,
    @InjectRepository(BoardEntity)
    private readonly boards: Repository<BoardEntity>,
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
    await this.boardAccess.assertMember(boardId, userId)

    const position = await this.nextPosition(boardId)

    const result = await this.columns.save(
      this.columns.create({
        boardId,
        title: dto.title,
        position,
        createdAt: new Date().toISOString(),
      }),
    )

    await this.touch(boardId)

    const column = await this.findOne(result.id)
    this.realtime.emitToBoard(boardId, 'column:created', column)

    return column
  }

  async update(
    columnId: number,
    userId: number,
    dto: UpdateColumnDto,
  ): Promise<BoardColumn> {
    const column = await this.findContext(columnId)
    await this.boardAccess.assertMember(column.boardId, userId)

    await this.columns.update({ id: columnId }, { title: dto.title })

    await this.touch(column.boardId)

    const updated = await this.findOne(columnId)
    this.realtime.emitToBoard(column.boardId, 'column:updated', updated)

    return updated
  }

  async remove(
    columnId: number,
    userId: number,
  ): Promise<{ columnId: number }> {
    const column = await this.findContext(columnId)
    await this.boardAccess.assertMember(column.boardId, userId)

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(BoardColumnEntity).delete(columnId)

      const remaining = await manager.getRepository(BoardColumnEntity).find({
        where: { boardId: column.boardId },
        order: { position: 'ASC', id: 'ASC' },
        select: { id: true },
      })

      await this.setPositions(
        remaining.map((item) => item.id),
        manager,
      )
    })

    await this.touch(column.boardId)
    this.realtime.emitToBoard(column.boardId, 'column:deleted', { columnId })

    return { columnId }
  }

  async reorder(
    boardId: number,
    userId: number,
    dto: ReorderColumnsDto,
  ): Promise<{ columnIds: number[]; columnsVersion: number }> {
    await this.boardAccess.assertMember(boardId, userId)

    const board = await this.boards.findOne({ where: { id: boardId } })

    if (!board) {
      throw new NotFoundException('Board not found')
    }

    if (board.columnsVersion !== dto.expectedVersion) {
      throw new ConflictException({
        code: 'COLUMN_VERSION_CONFLICT',
        message:
          'The columns were changed by another user. The board has been refreshed.',
      })
    }

    const existing = await this.columns.find({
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
      throw new BadRequestException(
        'columnIds must contain every board column exactly once',
      )
    }

    const columnsVersion = dto.expectedVersion + 1

    await this.dataSource.transaction(async (manager) => {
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
    })

    this.realtime.emitToBoard(boardId, 'column:reordered', {
      columnIds: dto.columnIds,
      columnsVersion,
    })

    return { columnIds: dto.columnIds, columnsVersion }
  }

  private async findContext(columnId: number): Promise<ColumnContext> {
    const column = await this.columns.findOne({ where: { id: columnId } })

    if (!column) {
      throw new NotFoundException('Column not found')
    }

    return { id: column.id, boardId: column.boardId }
  }

  private async findOne(columnId: number): Promise<BoardColumn> {
    const column = await this.columns.findOne({ where: { id: columnId } })

    if (!column) {
      throw new NotFoundException('Column not found')
    }

    const tasks = await this.tasks.find({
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

  private async nextPosition(boardId: number): Promise<number> {
    const row = await this.columns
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

  private async touch(boardId: number): Promise<void> {
    await this.boards.update(
      { id: boardId },
      { updatedAt: new Date().toISOString() },
    )
  }
}
