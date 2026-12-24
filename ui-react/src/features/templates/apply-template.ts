import { api } from '@/lib/api'
import type { BoardColumn, BoardSummary } from '@/lib/types'
import type { BoardTemplate } from './catalog'

export async function createBoardFromTemplate(
  template: BoardTemplate,
  boardName: string,
): Promise<BoardSummary> {
  const { data: board } = await api.post<BoardSummary>('/boards', {
    name: boardName,
  })

  try {
    for (const column of template.columns) {
      const { data: createdColumn } = await api.post<BoardColumn>(
        `/boards/${board.id}/columns`,
        { title: column.title },
      )

      for (const task of column.tasks) {
        await api.post(`/columns/${createdColumn.id}/tasks`, {
          title: task.title,
          ...(task.description ? { description: task.description } : {}),
        })
      }
    }
  } catch (error) {
    try {
      await api.delete(`/boards/${board.id}`)
    } catch {
      // Best effort: keep the original error for the user.
    }

    throw error
  }

  return board
}
