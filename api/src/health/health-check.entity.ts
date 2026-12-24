import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('health_checks')
export class HealthCheckEntity {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'text' })
  status!: string

  @Column({ type: 'text', default: 'unknown' })
  environment!: string

  @Column({
    type: 'text',
    name: 'checked_at',
    default: () => "datetime('now')",
  })
  checkedAt!: string
}
