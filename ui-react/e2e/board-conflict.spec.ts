import {
  expect,
  test,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from '@playwright/test'

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3001'
const FRONTEND_URL = process.env.E2E_FRONTEND_URL ?? 'http://localhost:3000'
const PASSWORD = 'password123'
const TOKEN_STORAGE_KEY = 'pipeline.accessToken'
const OWNER_USERNAME = 'pw-owner'
const MEMBER_USERNAME = 'pw-bob'

interface ColumnFixture {
  id: number
  title: string
}

interface BoardFixture {
  boardId: number
  boardName: string
  ownerToken: string
  memberToken: string
  todo: ColumnFixture
  doing: ColumnFixture
  done: ColumnFixture
  taskId?: number
}

interface BoardDetail {
  id: number
  name: string
  columnsVersion: number
  columns: Array<{
    id: number
    title: string
    tasks: Array<{ id: number; title: string; version: number }>
  }>
}

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

async function ensureUser(
  request: APIRequestContext,
  username: string,
  fullName: string,
) {
  const register = await request.post(`${API_URL}/users`, {
    data: { username, password: PASSWORD, fullName },
  })

  expect([201, 409]).toContain(register.status())

  const login = await request.post(`${API_URL}/auth/login`, {
    data: { username, password: PASSWORD },
  })

  expect(login.ok()).toBeTruthy()

  const body = (await login.json()) as { accessToken: string }
  return body.accessToken
}

async function createBoardFixture(
  request: APIRequestContext,
  options: { withTask?: boolean } = {},
): Promise<BoardFixture> {
  const ownerToken = await ensureUser(
    request,
    OWNER_USERNAME,
    'Playwright Owner',
  )
  const memberToken = await ensureUser(
    request,
    MEMBER_USERNAME,
    'Playwright Bob',
  )
  const boardName = `PW conflict ${Date.now()}`

  const boardResponse = await request.post(`${API_URL}/boards`, {
    headers: authHeaders(ownerToken),
    data: { name: boardName },
  })
  expect(boardResponse.status()).toBe(201)
  const board = (await boardResponse.json()) as { id: number }

  const memberResponse = await request.post(
    `${API_URL}/boards/${board.id}/members`,
    {
      headers: authHeaders(ownerToken),
      data: { username: MEMBER_USERNAME },
    },
  )
  expect(memberResponse.status()).toBe(201)

  const columns: ColumnFixture[] = []

  for (const title of ['Todo', 'Doing', 'Done']) {
    const columnResponse = await request.post(
      `${API_URL}/boards/${board.id}/columns`,
      {
        headers: authHeaders(ownerToken),
        data: { title },
      },
    )
    expect(columnResponse.status()).toBe(201)
    columns.push((await columnResponse.json()) as ColumnFixture)
  }

  let taskId: number | undefined

  if (options.withTask) {
    const taskResponse = await request.post(
      `${API_URL}/columns/${columns[0].id}/tasks`,
      {
        headers: authHeaders(ownerToken),
        data: {
          title: 'Conflict task',
          description: 'Moved by two stale clients.',
        },
      },
    )
    expect(taskResponse.status()).toBe(201)
    taskId = ((await taskResponse.json()) as { id: number }).id
  }

  return {
    boardId: board.id,
    boardName,
    ownerToken,
    memberToken,
    todo: columns[0],
    doing: columns[1],
    done: columns[2],
    taskId,
  }
}

async function fetchBoard(
  request: APIRequestContext,
  boardId: number,
  token: string,
) {
  const response = await request.get(`${API_URL}/boards/${boardId}`, {
    headers: authHeaders(token),
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()) as BoardDetail
}

function authenticatedState(token: string) {
  return {
    cookies: [],
    origins: [
      {
        origin: new URL(FRONTEND_URL).origin,
        localStorage: [{ name: TOKEN_STORAGE_KEY, value: token }],
      },
    ],
  }
}

async function disableSocketIo(context: BrowserContext) {
  await context.routeWebSocket(/\/socket\.io\//, (socket) => {
    socket.close({ code: 1000, reason: 'stale client' })
  })
}

async function stubStaleBoard(
  context: BrowserContext,
  boardId: number,
  snapshot: BoardDetail,
) {
  const apiOrigin = new URL(API_URL).origin
  const frontendOrigin = new URL(FRONTEND_URL).origin

  await context.route(
    (url) => url.origin === apiOrigin && url.pathname === `/boards/${boardId}`,
    async (route) => {
      if (route.request().method() !== 'GET') {
        await route.continue()
        return
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'access-control-allow-origin': frontendOrigin,
          'access-control-allow-credentials': 'true',
        },
        body: JSON.stringify(snapshot),
      })
    },
  )
}

function waitForTaskMove(page: Page, taskId: number) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      new URL(response.url()).pathname === `/tasks/${taskId}/move`,
  )
}

function waitForColumnReorder(page: Page, boardId: number) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      new URL(response.url()).pathname === `/boards/${boardId}/columns/reorder`,
  )
}

async function dragTask(page: Page, taskId: number, columnId: number) {
  const source = page.getByTestId(`task-${taskId}`)
  const target = page.getByTestId(`column-${columnId}`)

  await expect(source).toBeVisible()
  await expect(target).toBeVisible()

  const sourceBox = await source.boundingBox()
  const targetBox = await target.boundingBox()

  if (!sourceBox || !targetBox) {
    throw new Error('Could not measure the drag source or target')
  }

  const startX = sourceBox.x + sourceBox.width / 2
  const startY = sourceBox.y + 24
  const endX = targetBox.x + targetBox.width / 2
  const endY = targetBox.y + Math.min(targetBox.height / 2, 120)

  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.waitForTimeout(150)
  await page.mouse.move(startX + 12, startY, { steps: 4 })
  await page.mouse.move(endX, endY, { steps: 20 })
  await page.waitForTimeout(150)
  await page.mouse.up()
}

async function dragColumn(page: Page, title: string, targetColumnId: number) {
  const source = page.getByRole('button', { name: `Drag ${title}` })
  const target = page.getByTestId(`column-${targetColumnId}`)

  await expect(source).toBeVisible()
  await expect(target).toBeVisible()

  const sourceBox = await source.boundingBox()
  const targetBox = await target.boundingBox()

  if (!sourceBox || !targetBox) {
    throw new Error('Could not measure the column drag source or target')
  }

  const startX = sourceBox.x + sourceBox.width / 2
  const startY = sourceBox.y + sourceBox.height / 2
  const endX = targetBox.x + targetBox.width / 2
  const endY = targetBox.y + 60

  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.waitForTimeout(150)
  await page.mouse.move(startX + 12, startY, { steps: 4 })
  await page.mouse.move(endX, endY, { steps: 20 })
  await page.waitForTimeout(150)
  await page.mouse.up()
}

test('task drag from a stale client shows a version-conflict toast', async ({
  browser,
  request,
}) => {
  const fixture = await createBoardFixture(request, { withTask: true })
  const taskId = fixture.taskId

  if (!taskId) {
    throw new Error('Fixture task was not created')
  }

  const staleBoard = await fetchBoard(
    request,
    fixture.boardId,
    fixture.ownerToken,
  )

  const ownerContext = await browser.newContext({
    storageState: authenticatedState(fixture.ownerToken),
  })
  const memberContext = await browser.newContext({
    storageState: authenticatedState(fixture.memberToken),
  })

  try {
    await disableSocketIo(memberContext)
    await stubStaleBoard(memberContext, fixture.boardId, staleBoard)

    const ownerPage = await ownerContext.newPage()
    const memberPage = await memberContext.newPage()

    await ownerPage.goto(`/boards/${fixture.boardId}`)
    await memberPage.goto(`/boards/${fixture.boardId}`)

    await expect(ownerPage.getByTestId(`task-${taskId}`)).toBeVisible()
    await expect(memberPage.getByTestId(`task-${taskId}`)).toBeVisible()

    const ownerMove = waitForTaskMove(ownerPage, taskId)
    await dragTask(ownerPage, taskId, fixture.done.id)
    expect((await ownerMove).status()).toBe(201)
    await expect(
      ownerPage.getByTestId(`column-${fixture.done.id}`),
    ).toContainText('Conflict task')

    const staleMove = waitForTaskMove(memberPage, taskId)
    await dragTask(memberPage, taskId, fixture.doing.id)
    expect((await staleMove).status()).toBe(409)

    await expect(memberPage.getByTestId('board-conflict-toast')).toContainText(
      'This task was changed by another user. The board has been refreshed.',
    )
  } finally {
    await ownerContext.close()
    await memberContext.close()
    await request.delete(`${API_URL}/boards/${fixture.boardId}`, {
      headers: authHeaders(fixture.ownerToken),
    })
  }
})

test('column drag from a stale client shows a version-conflict toast', async ({
  browser,
  request,
}) => {
  const fixture = await createBoardFixture(request)
  const staleBoard = await fetchBoard(
    request,
    fixture.boardId,
    fixture.ownerToken,
  )

  const ownerContext = await browser.newContext({
    storageState: authenticatedState(fixture.ownerToken),
  })
  const memberContext = await browser.newContext({
    storageState: authenticatedState(fixture.memberToken),
  })

  try {
    await disableSocketIo(memberContext)
    await stubStaleBoard(memberContext, fixture.boardId, staleBoard)

    const ownerPage = await ownerContext.newPage()
    const memberPage = await memberContext.newPage()

    await ownerPage.goto(`/boards/${fixture.boardId}`)
    await memberPage.goto(`/boards/${fixture.boardId}`)

    await expect(
      ownerPage.getByTestId(`column-${fixture.todo.id}`),
    ).toBeVisible()
    await expect(
      memberPage.getByTestId(`column-${fixture.todo.id}`),
    ).toBeVisible()

    const ownerReorder = waitForColumnReorder(ownerPage, fixture.boardId)
    await dragColumn(ownerPage, fixture.todo.title, fixture.doing.id)
    expect((await ownerReorder).status()).toBe(201)

    const staleReorder = waitForColumnReorder(memberPage, fixture.boardId)
    await dragColumn(memberPage, fixture.todo.title, fixture.doing.id)
    expect((await staleReorder).status()).toBe(409)

    await expect(memberPage.getByTestId('board-conflict-toast')).toContainText(
      'The columns were changed by another user. The board has been refreshed.',
    )
  } finally {
    await ownerContext.close()
    await memberContext.close()
    await request.delete(`${API_URL}/boards/${fixture.boardId}`, {
      headers: authHeaders(fixture.ownerToken),
    })
  }
})
