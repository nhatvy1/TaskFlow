import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'citext', unique: true })
  username!: string

  @Column({ type: 'text' })
  password!: string

  @Column({ type: 'text', name: 'full_name' })
  fullName!: string

  @Column({ type: 'text', name: 'created_at' })
  createdAt!: string
}
