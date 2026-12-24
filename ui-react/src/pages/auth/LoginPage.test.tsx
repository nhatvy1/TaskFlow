import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { jsonResponse, renderAppAt, TEST_USER } from '@/test/renderApp'

vi.mock('@/hooks/useRealtime', () => ({
  useBoardsRealtime: () => 'connected',
  useBoardRealtime: () => 'connected',
}))

const loginResponse = {
  accessToken: 'token-1',
  tokenType: 'Bearer',
  expiresIn: 3600,
  user: TEST_USER,
}

function mockWorkspaceRequests() {
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/boards') {
      return jsonResponse([])
    }

    if (url === '/auth/me') {
      return jsonResponse(TEST_USER)
    }

    throw new Error(`Unexpected GET ${url}`)
  })
}

describe('LoginPage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('signs in with username and password, then opens workspaces', async () => {
    const user = userEvent.setup()
    mockWorkspaceRequests()
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue(jsonResponse(loginResponse))

    renderAppAt('/login')

    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }),
    ).toBeInTheDocument()

    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/auth/login', {
        username: 'alice',
        password: 'password123',
      })
    })

    expect(
      await screen.findByRole('heading', { name: 'Your workspaces' }),
    ).toBeInTheDocument()
    expect(window.localStorage.getItem('pipeline.accessToken')).toBe('token-1')
  })

  it('signs in with the demo account', async () => {
    const user = userEvent.setup()
    mockWorkspaceRequests()
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue(jsonResponse(loginResponse))

    renderAppAt('/login')

    await user.click(
      await screen.findByRole('button', { name: 'Try the demo account' }),
    )

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/auth/login', {
        username: 'alice',
        password: 'password123',
      })
    })

    expect(
      await screen.findByRole('heading', { name: 'Your workspaces' }),
    ).toBeInTheDocument()
  })
})
