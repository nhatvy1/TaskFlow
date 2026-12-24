import { describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { createBoardFromTemplate } from './apply-template'
import { findTemplate } from './catalog'

describe('createBoardFromTemplate', () => {
  it('creates a board with every template column and task', async () => {
    const template = findTemplate('kanban-basics')
    expect(template).toBeDefined()

    let columnId = 10
    const post = vi
      .spyOn(api, 'post')
      .mockImplementation(async (url: string) => {
        if (url === '/boards') {
          return { data: { id: 5 } } as never
        }

        if (url.endsWith('/columns')) {
          columnId += 1
          return { data: { id: columnId } } as never
        }

        return { data: {} } as never
      })

    const board = await createBoardFromTemplate(template!, 'My Kanban board')

    expect(board.id).toBe(5)
    expect(post).toHaveBeenCalledWith('/boards', { name: 'My Kanban board' })
    expect(post).toHaveBeenCalledWith('/boards/5/columns', { title: 'Backlog' })
    expect(post).toHaveBeenCalledWith('/columns/11/tasks', {
      title: 'Collect incoming requests',
      description: 'Capture ideas and asks as they arrive.',
    })
  })

  it('deletes the partially created board when a later call fails', async () => {
    const template = findTemplate('kanban-basics')!
    let callCount = 0
    vi.spyOn(api, 'post').mockImplementation(async () => {
      callCount += 1
      if (callCount === 1) {
        return { data: { id: 5 } } as never
      }
      throw new Error('column failed')
    })
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    await expect(
      createBoardFromTemplate(template, 'Broken board'),
    ).rejects.toThrow('column failed')
    expect(del).toHaveBeenCalledWith('/boards/5')
  })
})
