import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { EntityManager, Repository } from 'typeorm'
import { BoardMemberEntity } from '../entities/board-member.entity'
import type { BoardRole } from './board.types'

export interface BoardMembership {
  boardId: number
  userId: number
  role: BoardRole
}

@Injectable()
export class BoardAccessService {
  constructor(
    @InjectRepository(BoardMemberEntity)
    private readonly members: Repository<BoardMemberEntity>,
  ) {}

  async findMembership(
    boardId: number,
    userId: number,
    manager?: EntityManager,
  ): Promise<BoardMembership | undefined> {
    const repository = manager
      ? manager.getRepository(BoardMemberEntity)
      : this.members

    const membership = await repository.findOne({
      where: { boardId, userId },
    })

    if (!membership) {
      return undefined
    }

    return {
      boardId: membership.boardId,
      userId: membership.userId,
      role: membership.role,
    }
  }

  async assertMember(
    boardId: number,
    userId: number,
    manager?: EntityManager,
  ): Promise<BoardMembership> {
    const membership = await this.findMembership(boardId, userId, manager)

    if (!membership) {
      throw new NotFoundException('Board not found')
    }

    return membership
  }

  async assertOwner(
    boardId: number,
    userId: number,
    manager?: EntityManager,
  ): Promise<BoardMembership> {
    const membership = await this.assertMember(boardId, userId, manager)

    if (membership.role !== 'owner') {
      throw new ForbiddenException('Only the board owner can do this')
    }

    return membership
  }
}
