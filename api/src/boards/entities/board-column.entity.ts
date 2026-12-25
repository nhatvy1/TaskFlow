import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { BoardEntity } from './board.entity'

@Entity('board_columns')
@Index('idx_board_columns_board', ['boardId', 'position'], { unique: true })
export class BoardColumnEntity {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'integer', name: 'board_id' })
  boardId!: number

  @ManyToOne(() => BoardEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'board_id' })
  board!: BoardEntity

  @Column({ type: 'text' })
  title!: string

  @Column({ type: 'text', collation: 'C' })
  position!: string

  @Column({ type: 'text', name: 'created_at' })
  createdAt!: string
}
