import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { DataSource, EntityManager, Repository } from 'typeorm'
import { isUniqueConstraintViolation } from '../../database/query-errors'
import { UserEntity } from '../../users/user.entity'
import { UsersService } from '../../users/users.service'
import { BoardAccessService } from '../shared/board-access.service'
import { lockBoard } from '../shared/board-lock'
import { BoardColumnEntity } from '../entities/board-column.entity'
import { BoardMemberEntity } from '../entities/board-member.entity'
import { BoardEntity } from '../entities/board.entity'
import type {
  BoardColumn,
  BoardDetail,
  BoardMember,
  BoardSummary,
  BoardTask,
} from '../shared/board.types'
import type { AddBoardMemberDto } from './dto/add-board-member.dto'
import type { CreateBoardDto } from './dto/create-board.dto'
import type { UpdateBoardDto } from './dto/update-board.dto'
import { RealtimeGateway } from '../realtime/realtime.gateway'
import { TaskEntity } from '../entities/task.entity'

@Injectable()
export class BoardsService {
  constructor(
    @InjectRepository(BoardEntity)
    private readonly boards: Repository<BoardEntity>,
    @InjectRepository(BoardMemberEntity)
    private readonly members: Repository<BoardMemberEntity>,
    @InjectRepository(BoardColumnEntity)
    private readonly columns: Repository<BoardColumnEntity>,
    @InjectRepository(TaskEntity)
    private readonly tasks: Repository<TaskEntity>,
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly boardAccess: BoardAccessService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async findAllForUser(userId: number): Promise<BoardSummary[]> {
    return this.summaryQuery()
      .where('bm.user_id = :userId', { userId })
      .orderBy('b.updated_at', 'DESC')
      .addOrderBy('b.id', 'DESC')
      .getRawMany<BoardSummary>()
  }

  async findByIdForUser(boardId: number, userId: number): Promise<BoardDetail> {
    const board = await this.boards.findOne({ where: { id: boardId } })

    if (!board) {
      throw new NotFoundException('Board not found')
    }

    const membership = await this.boardAccess.assertMember(boardId, userId)

    return {
      id: board.id,
      name: board.name,
      ownerId: board.ownerId,
      role: membership.role,
      columnsVersion: board.columnsVersion,
      createdAt: board.createdAt,
      updatedAt: board.updatedAt,
      members: await this.findMembers(boardId),
      columns: await this.findColumns(boardId),
    }
  }

  async create(userId: number, dto: CreateBoardDto): Promise<BoardSummary> {
    const now = new Date().toISOString()

    const summary = await this.dataSource.transaction(async (manager) => {
      const board = await manager.getRepository(BoardEntity).save(
        manager.getRepository(BoardEntity).create({
          name: dto.name,
          ownerId: userId,
          columnsVersion: 1,
          createdAt: now,
          updatedAt: now,
        }),
      )

      await manager.getRepository(BoardMemberEntity).save({
        boardId: board.id,
        userId,
        role: 'owner',
        joinedAt: now,
      })

      const created = await this.findSummary(board.id, userId, manager)

      if (!created) {
        throw new NotFoundException('Board not found')
      }

      return created
    })

    this.realtime.emitToUser(userId, 'board:created', summary)

    return summary
  }

  async rename(
    boardId: number,
    userId: number,
    dto: UpdateBoardDto,
  ): Promise<BoardSummary> {
    const summary = await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, boardId)
      await this.boardAccess.assertOwner(boardId, userId, manager)
      await manager
        .getRepository(BoardEntity)
        .update(
          { id: boardId },
          { name: dto.name, updatedAt: new Date().toISOString() },
        )

      const renamed = await this.findSummary(boardId, userId, manager)

      if (!renamed) {
        throw new NotFoundException('Board not found')
      }

      return renamed
    })

    this.realtime.emitToBoard(boardId, 'board:updated', summary)

    return summary
  }

  async remove(boardId: number, userId: number): Promise<{ boardId: number }> {
    const memberIds = await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, boardId)
      await this.boardAccess.assertOwner(boardId, userId, manager)

      const members = await manager.getRepository(BoardMemberEntity).find({
        where: { boardId },
        select: { userId: true },
      })

      await manager.getRepository(BoardEntity).delete(boardId)

      return members.map((member) => member.userId)
    })

    for (const memberId of memberIds) {
      this.realtime.evictUserFromBoard(memberId, boardId)
      this.realtime.emitToUser(memberId, 'board:deleted', { boardId })
    }

    return { boardId }
  }

  async addMember(
    boardId: number,
    userId: number,
    dto: AddBoardMemberDto,
  ): Promise<BoardMember> {
    const joinedAt = new Date().toISOString()

    try {
      const result = await this.dataSource.transaction(async (manager) => {
        await lockBoard(manager, boardId)
        await this.boardAccess.assertOwner(boardId, userId, manager)

        const user = await this.usersService.findByUsername(dto.username)

        if (!user) {
          throw new NotFoundException('User not found')
        }

        const members = manager.getRepository(BoardMemberEntity)
        const existing = await members.findOne({
          where: { boardId, userId: user.id },
        })

        if (existing) {
          throw new ConflictException('User is already a member of this board')
        }

        await members.insert({
          boardId,
          userId: user.id,
          role: 'member',
          joinedAt,
        })

        await this.touch(boardId, manager)

        const summary = await this.findSummary(boardId, user.id, manager)

        if (!summary) {
          throw new NotFoundException('Board not found')
        }

        const member: BoardMember = {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          role: 'member',
          joinedAt,
        }

        return { member, summary }
      })

      this.realtime.emitToUser(
        result.member.id,
        'board:invited',
        result.summary,
      )
      this.realtime.emitToBoard(boardId, 'member:added', result.member)

      return result.member
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictException('User is already a member of this board')
      }

      throw error
    }
  }

  async removeMember(
    boardId: number,
    userId: number,
    memberId: number,
  ): Promise<{ userId: number }> {
    await this.dataSource.transaction(async (manager) => {
      await lockBoard(manager, boardId)
      await this.boardAccess.assertOwner(boardId, userId, manager)

      if (memberId === userId) {
        throw new BadRequestException('The board owner cannot be removed')
      }

      const members = manager.getRepository(BoardMemberEntity)
      const membership = await members.findOne({
        where: { boardId, userId: memberId },
      })

      if (!membership) {
        throw new NotFoundException('Member not found')
      }

      await members.delete({ boardId, userId: memberId })
      await this.touch(boardId, manager)
    })

    this.realtime.evictUserFromBoard(memberId, boardId)
    this.realtime.emitToUser(memberId, 'board:removed', { boardId })
    this.realtime.emitToBoard(boardId, 'member:removed', { userId: memberId })

    return { userId: memberId }
  }

  private summaryQuery(manager: EntityManager = this.dataSource.manager) {
    return manager
      .getRepository(BoardEntity)
      .createQueryBuilder('b')
      .select('b.id', 'id')
      .addSelect('b.name', 'name')
      .addSelect('b.owner_id', 'ownerId')
      .addSelect('bm.role', 'role')
      .addSelect(
        '(SELECT COUNT(*)::int FROM board_members m WHERE m.board_id = b.id)',
        'memberCount',
      )
      .addSelect('b.created_at', 'createdAt')
      .addSelect('b.updated_at', 'updatedAt')
      .innerJoin(BoardMemberEntity, 'bm', 'bm.board_id = b.id')
  }

  private async findSummary(
    boardId: number,
    userId: number,
    manager?: EntityManager,
  ): Promise<BoardSummary | undefined> {
    const summary = await this.summaryQuery(manager)
      .where('b.id = :boardId', { boardId })
      .andWhere('bm.user_id = :userId', { userId })
      .getRawOne<BoardSummary>()

    return summary ?? undefined
  }

  private async findMembers(boardId: number): Promise<BoardMember[]> {
    return this.members
      .createQueryBuilder('bm')
      .innerJoin(UserEntity, 'u', 'u.id = bm.user_id')
      .select('u.id', 'id')
      .addSelect('u.username', 'username')
      .addSelect('u.full_name', 'fullName')
      .addSelect('bm.role', 'role')
      .addSelect('bm.joined_at', 'joinedAt')
      .where('bm.board_id = :boardId', { boardId })
      .orderBy("CASE bm.role WHEN 'owner' THEN 0 ELSE 1 END", 'ASC')
      .addOrderBy('u.username', 'ASC')
      .getRawMany<BoardMember>()
  }

  private async findColumns(boardId: number): Promise<BoardColumn[]> {
    const columns = await this.columns.find({
      where: { boardId },
      order: { position: 'ASC', id: 'ASC' },
    })

    const tasks = await this.tasks
      .createQueryBuilder('t')
      .innerJoin(BoardColumnEntity, 'c', 'c.id = t.column_id')
      .where('c.board_id = :boardId', { boardId })
      .orderBy('t.position', 'ASC')
      .addOrderBy('t.id', 'ASC')
      .getMany()

    const tasksByColumn = new Map<number, BoardTask[]>()

    for (const task of tasks) {
      const current = tasksByColumn.get(task.columnId) ?? []
      current.push(task)
      tasksByColumn.set(task.columnId, current)
    }

    return columns.map((column) => ({
      id: column.id,
      boardId: column.boardId,
      title: column.title,
      position: column.position,
      tasks: tasksByColumn.get(column.id) ?? [],
    }))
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
