import { NotFoundException } from '@nestjs/common'
import { EntityManager } from 'typeorm'
import { BoardEntity } from '../entities/board.entity'

/**
 * Serialize all board-scoped writes across API instances by locking the board
 * row for the duration of the transaction.
 */
export async function lockBoard(
  manager: EntityManager,
  boardId: number,
): Promise<BoardEntity> {
  const board = await manager
    .getRepository(BoardEntity)
    .createQueryBuilder('b')
    .setLock('pessimistic_write')
    .where('b.id = :boardId', { boardId })
    .getOne()

  if (!board) {
    throw new NotFoundException('Board not found')
  }

  return board
}
