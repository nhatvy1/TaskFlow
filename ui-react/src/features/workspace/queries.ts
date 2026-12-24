import { api } from '@/lib/api'
import type {
  BoardDetail,
  BoardMember,
  BoardRole,
  BoardSummary,
} from '@/lib/types'

export interface WorkspaceOverview {
  boards: BoardSummary[]
  members: BoardMember[]
  role: BoardRole
}

export async function fetchBoards(): Promise<BoardSummary[]> {
  const { data } = await api.get<BoardSummary[]>('/boards')
  return data
}

export async function fetchBoardDetail(boardId: number): Promise<BoardDetail> {
  const { data } = await api.get<BoardDetail>(`/boards/${boardId}`)
  return data
}

export async function fetchWorkspaceOverview(): Promise<WorkspaceOverview> {
  const boards = await fetchBoards()

  if (boards.length === 0) {
    return { boards, members: [], role: 'member' }
  }

  const details = await Promise.all(
    boards.map((board) => fetchBoardDetail(board.id)),
  )

  const members = new Map<number, BoardMember>()

  details.forEach((detail) => {
    detail.members.forEach((member) => {
      members.set(member.id, member)
    })
  })

  return {
    boards,
    members: [...members.values()],
    role: boards.some((board) => board.role === 'owner') ? 'owner' : 'member',
  }
}
