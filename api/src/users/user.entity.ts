import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'text', unique: true, collation: 'NOCASE' })
  username!: string

  @Column({ type: 'text' })
  password!: string

  @Column({ type: 'text', name: 'full_name' })
  fullName!: string

  @Column({
    type: 'text',
    name: 'created_at',
    default: () => "datetime('now')",
  })
  createdAt!: string
}
