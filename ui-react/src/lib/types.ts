export type BoardRole = 'owner' | 'member'

export interface User {
  id: number
  username: string
  fullName: string
  createdAt: string
}

export interface LoginResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  user: User
}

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

export interface TaskPositionUpdate {
  id: number
  position: string
}

export interface BoardTask {
  id: number
  columnId: number
  title: string
  description: string | null
  position: string
  version: number
  createdAt: string
  updatedAt: string
}

export interface BoardColumn {
  id: number
  boardId: number
  title: string
  position: string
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

export interface MoveTaskResult {
  task: BoardTask
  fromColumnId: number
  toColumnId: number
  sourceTaskIds: number[]
  targetTaskIds: number[]
  reindexed: TaskPositionUpdate[]
}

export interface ColumnReorderResult {
  columnIds: number[]
  columnsVersion: number
  positions: TaskPositionUpdate[]
}

export interface TasksReindexedPayload {
  columnId: number
  positions: TaskPositionUpdate[]
}

export interface SocketEnvelope<T> {
  eventId: string
  boardId?: number
  occurredAt: string
  data: T
}
