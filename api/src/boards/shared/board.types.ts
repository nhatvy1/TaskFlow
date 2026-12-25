export type BoardRole = 'owner' | 'member'

export interface BoardSummary {
  id: number
  name: string
  ownerId: number
  role: BoardRole
  memberCount: number
  createdAt: string
  updatedAt: string
}

export interface BoardMember {
  id: number
  username: string
  fullName: string
  role: BoardRole
  joinedAt: string
}

export interface BoardTask {
  id: number
  columnId: number
  title: string
  description: string | null
  position: number
  version: number
  createdAt: string
  updatedAt: string
}

export interface BoardColumn {
  id: number
  boardId: number
  title: string
  position: number
  tasks: BoardTask[]
}

export interface BoardDetail {
  id: number
  name: string
  ownerId: number
  role: BoardRole
  columnsVersion: number
  createdAt: string
  updatedAt: string
  members: BoardMember[]
  columns: BoardColumn[]
}
