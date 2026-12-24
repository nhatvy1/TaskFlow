export interface User {
  id: number
  username: string
  password: string
  fullName: string
  createdAt: string
}

export type PublicUser = Omit<User, 'password'>
