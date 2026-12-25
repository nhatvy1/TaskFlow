import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm'
import { UserEntity } from '../../users/user.entity'
import { BoardEntity } from './board.entity'
import type { BoardRole } from '../shared/board.types'

@Entity('board_members')
@Index('idx_board_members_user', ['userId'])
export class BoardMemberEntity {
  @PrimaryColumn({ type: 'integer', name: 'board_id' })
  boardId!: number

  @ManyToOne(() => BoardEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'board_id' })
  board!: BoardEntity

  @PrimaryColumn({ type: 'integer', name: 'user_id' })
  userId!: number

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: UserEntity

  @Column({ type: 'text' })
  role!: BoardRole

  @Column({ type: 'text', name: 'joined_at' })
  joinedAt!: string
}
