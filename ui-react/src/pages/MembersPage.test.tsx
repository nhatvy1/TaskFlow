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

describe('MembersPage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    authenticate()
  })

  it('invites a member by username and reports success', async () => {
    const user = userEvent.setup()
    const now = new Date().toISOString()
    const board = {
      id: 7,
      name: 'Team board',
      ownerId: TEST_USER.id,
      role: 'owner' as const,
      memberCount: 1,
      createdAt: now,
      updatedAt: now,
    }
    const detail = {
      ...board,
      columnsVersion: 1,
      columns: [],
      members: [
        {
          id: TEST_USER.id,
          username: TEST_USER.username,
          fullName: TEST_USER.fullName,
          role: 'owner' as const,
          joinedAt: now,
        },
      ],
    }
    const invited = {
      id: 2,
      username: 'bob',
      fullName: 'Bob Tran',
      role: 'member' as const,
      joinedAt: now,
    }

    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/auth/me') {
        return jsonResponse(TEST_USER)
      }

      if (url === '/boards') {
        return jsonResponse([board])
      }

      if (url === '/boards/7') {
        return jsonResponse(detail)
      }

      throw new Error(`Unexpected GET ${url}`)
    })

    const post = vi.spyOn(api, 'post').mockResolvedValue(jsonResponse(invited))

    renderAppAt('/workspace/personal/members?board=7')

    expect(
      await screen.findByRole('heading', { name: 'Members' }),
    ).toBeInTheDocument()

    const input = await screen.findByLabelText('Invite by username')
    await user.type(input, 'bob')
    await user.click(screen.getByRole('button', { name: 'Invite' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/boards/7/members', {
        username: 'bob',
      })
    })

    expect(
      await screen.findByText(/Added Bob Tran \(@bob\)/),
    ).toBeInTheDocument()
  })
})
