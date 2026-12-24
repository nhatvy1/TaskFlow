import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import type { AuthUser, JwtPayload } from './auth.types'

interface AuthenticatedRequest extends Request {
  user?: AuthUser
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
    const [type, token] = request.headers.authorization?.split(' ') ?? []

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing bearer token')
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token)
      request.user = {
        id: payload.sub,
        username: payload.username,
      }

      return true
    } catch {
      throw new UnauthorizedException('Invalid or expired token')
    }
  }
}
