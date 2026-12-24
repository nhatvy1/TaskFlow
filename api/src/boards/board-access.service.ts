import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { BoardMemberEntity } from './board-member.entity'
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
  ): Promise<BoardMembership | undefined> {
    const membership = await this.members.findOne({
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
  ): Promise<BoardMembership> {
    const membership = await this.findMembership(boardId, userId)

    if (!membership) {
      throw new NotFoundException('Board not found')
    }

    return membership
  }

  async assertOwner(boardId: number, userId: number): Promise<BoardMembership> {
    const membership = await this.assertMember(boardId, userId)

    if (membership.role !== 'owner') {
      throw new ForbiddenException('Only the board owner can do this')
    }

    return membership
  }
}
