import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { BoardColumnEntity } from './board-column.entity'

@Entity('tasks')
@Index('idx_tasks_column', ['columnId', 'position'], { unique: true })
export class TaskEntity {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'integer', name: 'column_id' })
  columnId!: number

  @ManyToOne(() => BoardColumnEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'column_id' })
  column!: BoardColumnEntity

  @Column({ type: 'text' })
  title!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'text', collation: 'C' })
  position!: string

  @Column({ type: 'integer', default: 1 })
  version!: number

  @Column({ type: 'text', name: 'created_at' })
  createdAt!: string

  @Column({ type: 'text', name: 'updated_at' })
  updatedAt!: string
}
