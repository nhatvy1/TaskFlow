import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'
import { UsersService } from '../users/users.service'
import { JWT_EXPIRES_IN } from './auth.constants'
import type { JwtPayload, LoginResponse } from './auth.types'
import type { LoginDto } from './dto/login.dto'
import type { PublicUser } from '../users/user.types'

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.usersService.findByUsername(dto.username)
    const passwordMatches =
      user !== undefined && (await bcrypt.compare(dto.password, user.password))

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid username or password')
    }

    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
    }

    const accessToken = await this.jwtService.signAsync(payload)

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: JWT_EXPIRES_IN,
      user: this.usersService.toPublicUser(user),
    }
  }

  async me(userId: number): Promise<PublicUser> {
    const user = await this.usersService.findById(userId)

    if (!user) {
      throw new UnauthorizedException('User no longer exists')
    }

    return this.usersService.toPublicUser(user)
  }
}
