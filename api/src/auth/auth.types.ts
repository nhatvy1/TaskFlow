import type { PublicUser } from '../users/user.types'

export interface JwtPayload {
  sub: number
  username: string
}

export interface AuthUser {
  id: number
  username: string
}

export interface LoginResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  user: PublicUser
}
