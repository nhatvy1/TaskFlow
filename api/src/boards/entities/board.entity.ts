import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { UserEntity } from '../../users/user.entity'

@Entity('boards')
@Index('idx_boards_owner', ['ownerId'])
export class BoardEntity {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'text' })
  name!: string

  @Column({ type: 'integer', name: 'owner_id' })
  ownerId!: number

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner!: UserEntity

  @Column({ type: 'integer', name: 'columns_version', default: 1 })
  columnsVersion!: number

  @Column({ type: 'text', name: 'created_at' })
  createdAt!: string

  @Column({ type: 'text', name: 'updated_at' })
  updatedAt!: string
}
