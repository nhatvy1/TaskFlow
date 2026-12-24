import { IsInt, Min } from 'class-validator'

export class MoveTaskDto {
  @IsInt()
  toColumnId!: number

  @IsInt()
  @Min(0)
  toIndex!: number

  @IsInt()
  @Min(1)
  expectedVersion!: number
}
