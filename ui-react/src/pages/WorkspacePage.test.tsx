import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import {
  authenticate,
  jsonResponse,
  renderAppAt,
  TEST_USER,
} from '@/test/renderApp'

vi.mock('@/hooks/useRealtime', () => ({
  useBoardsRealtime: () => 'connected',
  useBoardRealtime: () => 'connected',
}))

describe('WorkspacePage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    authenticate()
  })

  it('creates a new board and opens it', async () => {
    const user = userEvent.setup()
    const now = new Date().toISOString()
    const board = {
      id: 99,
      name: 'Sprint board',
      ownerId: TEST_USER.id,
      role: 'owner' as const,
      memberCount: 1,
      createdAt: now,
      updatedAt: now,
    }

    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/auth/me') {
        return jsonResponse(TEST_USER)
      }

      if (url === '/boards') {
        return jsonResponse([])
      }

      if (url === '/boards/99') {
        return jsonResponse({
          ...board,
          columnsVersion: 1,
          members: [
            {
              id: TEST_USER.id,
              username: TEST_USER.username,
              fullName: TEST_USER.fullName,
              role: 'owner',
              joinedAt: now,
            },
          ],
          columns: [],
        })
      }

      throw new Error(`Unexpected GET ${url}`)
    })

    const post = vi.spyOn(api, 'post').mockResolvedValue(jsonResponse(board))

    renderAppAt('/workspace/personal')

    expect(
      await screen.findByRole('heading', { name: 'Personal workspace' }),
    ).toBeInTheDocument()

    const newBoardButtons = await screen.findAllByRole('button', {
      name: 'New board',
    })
    await user.click(newBoardButtons[0])

    expect(
      await screen.findByRole('heading', { name: 'Create a board' }),
    ).toBeInTheDocument()

    await user.type(screen.getByLabelText('Board name'), 'Sprint board')
    await user.click(screen.getByRole('button', { name: 'Create board' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/boards', { name: 'Sprint board' })
    })

    expect(
      await screen.findByRole('heading', { name: 'Sprint board' }),
    ).toBeInTheDocument()
  })
})
