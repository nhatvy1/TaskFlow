import { expect, test, type APIRequestContext } from '@playwright/test'

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3001'
const PASSWORD = 'password123'
const TOKEN_STORAGE_KEY = 'pipeline.accessToken'

async function ensureUser(
  request: APIRequestContext,
  username: string,
  fullName: string,
) {
  await request.post(`${API_URL}/users`, {
    data: { username, password: PASSWORD, fullName },
  })

  const login = await request.post(`${API_URL}/auth/login`, {
    data: { username, password: PASSWORD },
  })
  expect(login.ok()).toBeTruthy()
  const body = (await login.json()) as { accessToken: string }
  return body.accessToken
}

async function createBoard(
  request: APIRequestContext,
  token: string,
  name: string,
) {
  const response = await request.post(`${API_URL}/boards`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { name },
  })
  expect(response.status()).toBe(201)
  return (await response.json()) as { id: number }
}

test('signs in on /login and opens workspaces', async ({ page, request }) => {
  const username = `pw-login-${Date.now()}`
  await ensureUser(request, username, 'Login Tester')

  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page).toHaveURL(/\/workspaces$/)
  await expect(
    page.getByRole('heading', { name: 'Your workspaces' }),
  ).toBeVisible()
})

test('creates a board from the workspace page', async ({ page, request }) => {
  const username = `pw-create-${Date.now()}`
  const token = await ensureUser(request, username, 'Create Tester')
  const boardName = `Created board ${Date.now()}`

  await page.addInitScript(
    ([key, value]) => {
      localStorage.setItem(key, value)
    },
    [TOKEN_STORAGE_KEY, token] as const,
  )
  await page.goto('/workspace/personal')

  await expect(
    page.getByRole('heading', { name: 'Personal workspace' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'New board' }).first().click()
  await page.getByLabel('Board name').fill(boardName)
  await page.getByRole('button', { name: 'Create board' }).click()

  await expect(page).toHaveURL(/\/boards\/\d+$/)
  await expect(page.getByRole('heading', { name: boardName })).toBeVisible()

  const boardId = Number(new URL(page.url()).pathname.split('/').pop())
  await request.delete(`${API_URL}/boards/${boardId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
})

test('invites a member by username from the members page', async ({
  page,
  request,
}) => {
  const ownerUsername = `pw-owner-${Date.now()}`
  const memberUsername = `pw-member-${Date.now()}`
  const ownerToken = await ensureUser(request, ownerUsername, 'Board Owner')
  await ensureUser(request, memberUsername, 'Board Member')
  const board = await createBoard(
    request,
    ownerToken,
    `Members board ${Date.now()}`,
  )

  await page.addInitScript(
    ([key, value]) => {
      localStorage.setItem(key, value)
    },
    [TOKEN_STORAGE_KEY, ownerToken] as const,
  )
  await page.goto(`/workspace/personal/members?board=${board.id}`)

  await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible()
  await page.getByLabel('Invite by username').fill(memberUsername)
  await page.getByRole('button', { name: 'Invite' }).click()

  await expect(page.getByText(/Added Board Member/)).toBeVisible()
  await expect(page.getByText(`@${memberUsername}`)).toBeVisible()

  await request.delete(`${API_URL}/boards/${board.id}`, {
    headers: { Authorization: `Bearer ${ownerToken}` },
  })
})

test('template filters are stored in the URL', async ({ page }) => {
  await page.goto('/templates?category=study&q=thesis')

  await expect(page.getByText(/Showing 1 of \d+ templates/)).toBeVisible()
  await expect(
    page.getByRole('link', { name: /Thesis research/ }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Kanban basics/ })).toHaveCount(0)
  await expect(page).toHaveURL(/category=study/)
  await expect(page).toHaveURL(/q=thesis/)
})
