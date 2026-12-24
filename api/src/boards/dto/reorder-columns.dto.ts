import { ArrayUnique, IsArray, IsInt, Min } from 'class-validator'

export class ReorderColumnsDto {
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  columnIds!: number[]

  @IsInt()
  @Min(1)
  expectedVersion!: number
}
