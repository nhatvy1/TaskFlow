import { IsString, Matches, MaxLength, MinLength } from 'class-validator'

export class CreateUserDto {
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[a-zA-Z0-9_.-]+$/, {
    message:
      'username can only contain letters, numbers, dots, underscores and hyphens',
  })
  username!: string

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  fullName!: string
}
