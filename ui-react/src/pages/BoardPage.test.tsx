import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { boardBackgroundStorageKey } from '@/features/board/backgrounds'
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

describe('BoardPage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    authenticate()
  })

  function mockBoard() {
    const now = new Date().toISOString()
    const detail = {
      id: 7,
      name: 'Sprint board',
      ownerId: TEST_USER.id,
      role: 'owner' as const,
      columnsVersion: 1,
      members: [
        {
          id: TEST_USER.id,
          username: TEST_USER.username,
          fullName: TEST_USER.fullName,
          role: 'owner' as const,
          joinedAt: now,
        },
      ],
      columns: [],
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

      if (url === '/boards/7') {
        return jsonResponse(detail)
      }

      throw new Error(`Unexpected GET ${url}`)
    })
  }

  it('keeps board management in the header menu without a duplicate sign out', async () => {
    const user = userEvent.setup()
    mockBoard()

    renderAppAt('/boards/7')

    expect(
      await screen.findByRole('heading', { name: 'Sprint board' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Board actions' }))

    expect(
      await screen.findByRole('menuitem', { name: /Rename board/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: /Delete board/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: /Sign out/ }),
    ).not.toBeInTheDocument()
  })

  it('applies a TaskFlow background and persists it for the board', async () => {
    const user = userEvent.setup()
    mockBoard()

    renderAppAt('/boards/7')

    expect(
      await screen.findByRole('heading', { name: 'Sprint board' }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Change board background' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Board background' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Blue hour/ }))

    const background = await screen.findByTestId('board-background')
    expect(background).toHaveAttribute('data-background-kind', 'preset')
    expect(background.querySelector('img')?.getAttribute('src')).toMatch(
      /^(data:image\/svg\+xml|.*blue-hour.*\.svg)/,
    )

    const stored = window.localStorage.getItem(
      boardBackgroundStorageKey(TEST_USER.id, 7),
    )
    expect(stored).toBe(JSON.stringify({ kind: 'preset', id: 'blue-hour' }))

    await user.click(screen.getByRole('button', { name: 'Done' }))

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: 'Board background' }),
      ).not.toBeInTheDocument()
    })
  })

  it('restores a saved background when the board opens', async () => {
    mockBoard()
    window.localStorage.setItem(
      boardBackgroundStorageKey(TEST_USER.id, 7),
      JSON.stringify({ kind: 'three', id: 'aurora' }),
    )

    renderAppAt('/boards/7')

    const background = await screen.findByTestId('board-background')
    expect(background).toHaveAttribute('data-background-kind', 'three')
  })
})
