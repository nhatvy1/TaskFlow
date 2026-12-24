import { ConflictException, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import * as bcrypt from 'bcryptjs'
import { Repository } from 'typeorm'
import { isUniqueConstraintViolation } from '../database/query-errors'
import type { CreateUserDto } from './dto/create-user.dto'
import { UserEntity } from './user.entity'
import type { PublicUser, User } from './user.types'

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  async findByUsername(username: string): Promise<User | undefined> {
    const user = await this.users.findOne({ where: { username } })

    return user ?? undefined
  }

  async findById(id: number): Promise<User | undefined> {
    const user = await this.users.findOne({ where: { id } })

    return user ?? undefined
  }

  async create(dto: CreateUserDto): Promise<PublicUser> {
    if (await this.findByUsername(dto.username)) {
      throw new ConflictException('Username is already taken')
    }

    const password = await bcrypt.hash(dto.password, 10)

    try {
      const user = await this.users.save(
        this.users.create({
          username: dto.username,
          password,
          fullName: dto.fullName,
          createdAt: new Date().toISOString(),
        }),
      )

      return this.toPublicUser(user)
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictException('Username is already taken')
      }

      throw error
    }
  }

  toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      createdAt: user.createdAt,
    }
  }
}
