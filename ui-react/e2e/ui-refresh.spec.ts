import { expect, test, type APIRequestContext } from '@playwright/test'

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3001'
const PASSWORD = 'password123'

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

test('sign-in shows the centered card and demo action', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: 'Move work forward, together.' }),
  ).toBeVisible()
  await expect(
    page
      .getByRole('link', { name: 'TaskFlow' })
      .first()
      .getByRole('img', { name: 'TaskFlow' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Try the demo account' }),
  ).toBeVisible()
})

test('clicking a card opens the edit dialog', async ({ page, request }) => {
  const username = `pw-ui-${Date.now()}`
  const token = await ensureUser(request, username, 'UI Tester')

  const boardResponse = await request.post(`${API_URL}/boards`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { name: 'UI board' },
  })
  expect(boardResponse.status()).toBe(201)
  const board = (await boardResponse.json()) as { id: number }

  const columnResponse = await request.post(
    `${API_URL}/boards/${board.id}/columns`,
    {
      headers: { Authorization: `Bearer ${token}` },
      data: { title: 'Todo' },
    },
  )
  expect(columnResponse.status()).toBe(201)
  const column = (await columnResponse.json()) as { id: number }

  const taskResponse = await request.post(
    `${API_URL}/columns/${column.id}/tasks`,
    {
      headers: { Authorization: `Bearer ${token}` },
      data: { title: 'Click me', description: 'Open the dialog' },
    },
  )
  expect(taskResponse.status()).toBe(201)
  const task = (await taskResponse.json()) as { id: number }

  await page.addInitScript((value) => {
    localStorage.setItem('pipeline.accessToken', value)
  }, token)

  await page.goto(`/boards/${board.id}`)
  await page.getByTestId(`task-${task.id}`).click()

  await expect(
    page.getByRole('heading', { name: 'Update this card' }),
  ).toBeVisible()
  await expect(page.getByLabel('Title')).toHaveValue('Click me')

  await request.delete(`${API_URL}/boards/${board.id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
})

test('mobile board keeps one snap column visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })

  const username = `pw-mobile-${Date.now()}`
  const token = await ensureUser(page.request, username, 'Mobile Tester')

  const boardResponse = await page.request.post(`${API_URL}/boards`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { name: 'Mobile board' },
  })
  const board = (await boardResponse.json()) as { id: number }

  await page.request.post(`${API_URL}/boards/${board.id}/columns`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { title: 'Todo' },
  })

  await page.addInitScript((value) => {
    localStorage.setItem('pipeline.accessToken', value)
  }, token)

  await page.goto(`/boards/${board.id}`)

  const column = page.getByTestId(/^column-/).first()
  await expect(column).toBeVisible()

  const box = await column.boundingBox()
  expect(box?.width ?? 0).toBeLessThanOrEqual(390)
})
