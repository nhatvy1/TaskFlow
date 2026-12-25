import { INestApplication, ValidationPipe } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import type { AddressInfo } from 'node:net'
import type { App } from 'supertest/types'
import { io, Socket } from 'socket.io-client'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { AppModule } from '../src/app.module'
import { RealtimeGateway } from '../src/boards/realtime/realtime.gateway'
import { RedisIoAdapter } from '../src/redis/redis-io.adapter'
import { prepareTestDatabase, truncateAllTables } from './helpers/test-db'

interface AuthResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: {
    id: number
    username: string
    fullName: string
    createdAt: string
  }
}

interface BoardSummary {
  id: number
  name: string
  ownerId: number
  role: string
  memberCount: number
  createdAt: string
  updatedAt: string
}

interface BoardColumn {
  id: number
  boardId: number
  title: string
  position: number
  tasks: BoardTask[]
}

interface BoardTask {
  id: number
  columnId: number
  title: string
  description: string | null
  position: number
  version: number
  createdAt: string
  updatedAt: string
}

interface BoardDetailResponse {
  id: number
  ownerId: number
  role: string
  columnsVersion: number
  members: { username: string; role: string }[]
  columns: BoardColumn[]
}

interface HealthCheck {
  status: string
  latencyMs: number
}

interface HealthResponse {
  status: string
  environment: string
  checkedAt: string
  checks?: {
    postgres: HealthCheck
    redis: HealthCheck
  }
}

interface RealtimeEnvelope {
  eventId: string
  boardId: number | null
  occurredAt: string
  data: unknown
}

function connectSocket(
  baseUrl: string,
  token: string,
): Promise<{ socket: Socket; connected: { userId: number } }> {
  return new Promise((resolve, reject) => {
    const socket = io(`${baseUrl}/boards`, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
    })
    const timer = setTimeout(() => {
      socket.close()
      reject(new Error('Socket connection timed out'))
    }, 5000)

    socket.once('connected', (payload: { userId: number }) => {
      clearTimeout(timer)
      resolve({ socket, connected: payload })
    })
    socket.once('connect_error', (error: Error) => {
      clearTimeout(timer)
      socket.close()
      reject(error)
    })
  })
}

function joinBoard(socket: Socket, boardId: number): Promise<unknown> {
  return socket.timeout(5000).emitWithAck('board:join', { boardId })
}

function waitForEvent<T>(socket: Socket, event: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler)
      reject(new Error(`Timed out waiting for event ${event}`))
    }, 5000)
    const handler = (payload: T) => {
      clearTimeout(timer)
      resolve(payload)
    }
    socket.once(event, handler)
  })
}

async function waitForSocketToLeave(
  gateway: RealtimeGateway,
  room: string,
  socketId: string,
): Promise<void> {
  const deadline = Date.now() + 3000

  while (Date.now() < deadline) {
    const sockets = await gateway.server.in(room).fetchSockets()

    if (!sockets.some((socket) => socket.id === socketId)) {
      return
    }

    await new Promise((resolve) => setTimeout(resolve, 25))
  }

  throw new Error(`Socket ${socketId} is still in room ${room}`)
}

describe('TaskFlow API (e2e, PostgreSQL)', () => {
  let app: INestApplication
  let dataSource: DataSource
  let adapter: RedisIoAdapter
  let baseUrl: string
  const openSockets: Socket[] = []

  function api() {
    return request(app.getHttpServer() as App)
  }

  beforeAll(async () => {
    await prepareTestDatabase()

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()

    app = moduleFixture.createNestApplication()
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )

    adapter = new RedisIoAdapter(app)
    await adapter.connectToRedis()
    app.useWebSocketAdapter(adapter)

    await app.listen(0)
    const httpServer = app.getHttpServer() as {
      address: () => AddressInfo
    }
    const address = httpServer.address()
    baseUrl = `http://127.0.0.1:${address.port}`
    dataSource = app.get(DataSource)
  })

  beforeEach(async () => {
    await truncateAllTables(dataSource)
  })

  afterAll(async () => {
    for (const socket of openSockets) {
      socket.close()
    }
    await adapter.disconnect()
    await app.close()
  })

  async function registerUser(
    username: string,
    fullName: string,
  ): Promise<{ id: number; username: string; fullName: string }> {
    const response = await api()
      .post('/users')
      .send({ username, password: 'password123', fullName })
      .expect(201)
    return response.body as { id: number; username: string; fullName: string }
  }

  async function login(
    username: string,
    password = 'password123',
  ): Promise<AuthResponse> {
    const response = await api()
      .post('/auth/login')
      .send({ username, password })
      .expect(200)
    return response.body as AuthResponse
  }

  it('registers users, rejects duplicate usernames case-insensitively and supports auth/me', async () => {
    const alice = await registerUser('Alice', 'Alice Nguyen')
    expect(alice).toMatchObject({
      username: 'Alice',
      fullName: 'Alice Nguyen',
    })
    expect(typeof alice.id).toBe('number')

    const duplicate = await api()
      .post('/users')
      .send({
        username: 'alice',
        password: 'password123',
        fullName: 'Duplicate',
      })
      .expect(409)
    expect(duplicate.body).toMatchObject({
      message: 'Username is already taken',
    })

    const loginResponse = await login('ALICE')
    expect(loginResponse.tokenType).toBe('Bearer')
    expect(loginResponse.expiresIn).toBe(60 * 60 * 24 * 7)
    expect(typeof loginResponse.accessToken).toBe('string')
    expect(loginResponse.user).toMatchObject({
      id: alice.id,
      username: 'Alice',
      fullName: 'Alice Nguyen',
    })
    expect(loginResponse.user).not.toHaveProperty('password')

    await api()
      .post('/auth/login')
      .send({ username: 'alice', password: 'wrong-password' })
      .expect(401)

    const me = await api()
      .get('/auth/me')
      .set('Authorization', `Bearer ${loginResponse.accessToken}`)
      .expect(200)
    expect(me.body).toMatchObject({
      id: alice.id,
      username: 'Alice',
      fullName: 'Alice Nguyen',
    })
    expect(me.body).not.toHaveProperty('password')
  })

  it('supports board/member/column/task flows with PostgreSQL types and optimistic conflicts', async () => {
    const alice = await registerUser('alice', 'Alice Nguyen')
    const bob = await registerUser('bob', 'Bob Tran')
    const aliceAuth = await login('alice')
    const bobAuth = await login('bob')
    const aliceHeader = { Authorization: `Bearer ${aliceAuth.accessToken}` }
    const bobHeader = { Authorization: `Bearer ${bobAuth.accessToken}` }

    const boardResponse = await api()
      .post('/boards')
      .set(aliceHeader)
      .send({ name: 'Board' })
      .expect(201)
    const board = boardResponse.body as BoardSummary
    expect(typeof board.memberCount).toBe('number')
    expect(board.memberCount).toBe(1)

    const list = await api().get('/boards').set(aliceHeader).expect(200)
    expect(list.body).toHaveLength(1)
    expect(typeof (list.body as BoardSummary[])[0].memberCount).toBe('number')

    await api().get(`/boards/${board.id}`).set(bobHeader).expect(404)

    const addMember = await api()
      .post(`/boards/${board.id}/members`)
      .set(aliceHeader)
      .send({ username: 'BOB' })
      .expect(201)
    expect(addMember.body).toMatchObject({
      id: bob.id,
      username: 'bob',
      fullName: 'Bob Tran',
      role: 'member',
    })

    await api()
      .post(`/boards/${board.id}/members`)
      .set(aliceHeader)
      .send({ username: 'bob' })
      .expect(409)

    const bobList = await api().get('/boards').set(bobHeader).expect(200)
    expect((bobList.body as BoardSummary[])[0]).toMatchObject({
      id: board.id,
      role: 'member',
      memberCount: 2,
    })

    const todoResponse = await api()
      .post(`/boards/${board.id}/columns`)
      .set(aliceHeader)
      .send({ title: 'Todo' })
      .expect(201)
    const todo = todoResponse.body as BoardColumn
    expect(todo).toMatchObject({
      boardId: board.id,
      title: 'Todo',
      position: 0,
      tasks: [],
    })

    const doingResponse = await api()
      .post(`/boards/${board.id}/columns`)
      .set(bobHeader)
      .send({ title: 'Doing' })
      .expect(201)
    const doing = doingResponse.body as BoardColumn

    const reorder = await api()
      .post(`/boards/${board.id}/columns/reorder`)
      .set(aliceHeader)
      .send({ columnIds: [doing.id, todo.id], expectedVersion: 1 })
      .expect(201)
    expect(reorder.body).toEqual({
      columnIds: [doing.id, todo.id],
      columnsVersion: 2,
    })

    const staleReorder = await api()
      .post(`/boards/${board.id}/columns/reorder`)
      .set(aliceHeader)
      .send({ columnIds: [todo.id, doing.id], expectedVersion: 1 })
      .expect(409)
    expect(staleReorder.body).toMatchObject({
      code: 'COLUMN_VERSION_CONFLICT',
    })

    const taskResponse = await api()
      .post(`/columns/${todo.id}/tasks`)
      .set(aliceHeader)
      .send({ title: 'Task 1', description: 'First task' })
      .expect(201)
    const task = taskResponse.body as BoardTask
    expect(task).toMatchObject({
      columnId: todo.id,
      title: 'Task 1',
      description: 'First task',
      position: 0,
      version: 1,
    })

    const updatedTask = await api()
      .patch(`/tasks/${task.id}`)
      .set(aliceHeader)
      .send({ title: 'Task 1 updated' })
      .expect(200)
    expect(updatedTask.body).toMatchObject({
      id: task.id,
      title: 'Task 1 updated',
      description: 'First task',
      version: 2,
    })

    const move = await api()
      .post(`/tasks/${task.id}/move`)
      .set(aliceHeader)
      .send({
        toColumnId: doing.id,
        toIndex: 0,
        expectedVersion: 2,
      })
      .expect(201)
    expect(move.body).toMatchObject({
      fromColumnId: todo.id,
      toColumnId: doing.id,
      sourceTaskIds: [],
      targetTaskIds: [task.id],
      task: {
        id: task.id,
        columnId: doing.id,
        position: 0,
        version: 3,
      },
    })

    const conflictMove = await api()
      .post(`/tasks/${task.id}/move`)
      .set(aliceHeader)
      .send({
        toColumnId: todo.id,
        toIndex: 0,
        expectedVersion: 2,
      })
      .expect(409)
    expect(conflictMove.body).toMatchObject({
      code: 'TASK_VERSION_CONFLICT',
    })

    const detail = await api()
      .get(`/boards/${board.id}`)
      .set(bobHeader)
      .expect(200)
    const detailBody = detail.body as BoardDetailResponse
    expect(detailBody).toMatchObject({
      id: board.id,
      ownerId: alice.id,
      role: 'member',
      columnsVersion: 2,
    })
    expect(
      detailBody.members.map((member) => ({
        username: member.username,
        role: member.role,
      })),
    ).toEqual([
      { username: 'alice', role: 'owner' },
      { username: 'bob', role: 'member' },
    ])
    const detailColumns = detailBody.columns
    expect(detailColumns.map((column) => column.id)).toEqual([
      doing.id,
      todo.id,
    ])
    expect(detailColumns[0].tasks).toHaveLength(1)
    expect(detailColumns[0].tasks[0]).toMatchObject({
      id: task.id,
      columnId: doing.id,
      title: 'Task 1 updated',
      position: 0,
      version: 3,
    })
    expect(detailColumns[1].tasks).toEqual([])

    const removeMember = await api()
      .delete(`/boards/${board.id}/members/${bob.id}`)
      .set(aliceHeader)
      .expect(200)
    expect(removeMember.body).toEqual({ userId: bob.id })

    const deleteTask = await api()
      .delete(`/tasks/${task.id}`)
      .set(aliceHeader)
      .expect(200)
    expect(deleteTask.body).toEqual({ taskId: task.id })

    const health = await api().get('/health').expect(200)
    const healthBody = health.body as HealthResponse
    expect(healthBody).toMatchObject({
      status: 'UP',
      environment: 'test',
      checks: {
        postgres: { status: 'UP' },
        redis: { status: 'UP' },
      },
    })
    expect(typeof healthBody.checkedAt).toBe('string')
    expect(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(
        healthBody.checkedAt,
      ),
    ).toBe(true)

    const ready = await api().get('/health/ready').expect(200)
    expect((ready.body as HealthResponse).status).toBe('UP')

    const live = await api().get('/health/live').expect(200)
    expect(live.body as HealthResponse).toMatchObject({
      status: 'UP',
      environment: 'test',
    })
  })

  it('emits realtime event envelopes through the Redis adapter', async () => {
    const alice = await registerUser('alice', 'Alice Nguyen')
    const bob = await registerUser('bob', 'Bob Tran')
    const aliceAuth = await login('alice')
    const bobAuth = await login('bob')
    const aliceHeader = { Authorization: `Bearer ${aliceAuth.accessToken}` }

    const boardResponse = await api()
      .post('/boards')
      .set(aliceHeader)
      .send({ name: 'Realtime Board' })
      .expect(201)
    const board = boardResponse.body as BoardSummary

    await api()
      .post(`/boards/${board.id}/members`)
      .set(aliceHeader)
      .send({ username: 'bob' })
      .expect(201)

    const aliceSocket = await connectSocket(baseUrl, aliceAuth.accessToken)
    const bobSocket = await connectSocket(baseUrl, bobAuth.accessToken)
    openSockets.push(aliceSocket.socket, bobSocket.socket)

    expect(aliceSocket.connected).toEqual({ userId: alice.id })
    expect(bobSocket.connected).toEqual({ userId: bob.id })

    await joinBoard(aliceSocket.socket, board.id)
    await joinBoard(bobSocket.socket, board.id)

    const aliceEvent = waitForEvent<RealtimeEnvelope>(
      aliceSocket.socket,
      'column:created',
    )
    const bobEvent = waitForEvent<RealtimeEnvelope>(
      bobSocket.socket,
      'column:created',
    )

    const columnResponse = await api()
      .post(`/boards/${board.id}/columns`)
      .set(aliceHeader)
      .send({ title: 'Realtime Column' })
      .expect(201)

    const [receivedByAlice, receivedByBob] = await Promise.all([
      aliceEvent,
      bobEvent,
    ])

    for (const envelope of [receivedByAlice, receivedByBob]) {
      expect(envelope).toMatchObject({
        boardId: board.id,
        data: {
          id: (columnResponse.body as BoardColumn).id,
          title: 'Realtime Column',
        },
      })
      expect(typeof envelope.eventId).toBe('string')
      expect(envelope.eventId.length).toBeGreaterThan(0)
      expect(typeof envelope.occurredAt).toBe('string')
      expect(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(
          envelope.occurredAt,
        ),
      ).toBe(true)
    }

    const gateway = app.get(RealtimeGateway)
    const bobRemoved = waitForEvent<RealtimeEnvelope>(
      bobSocket.socket,
      'board:removed',
    )

    await api()
      .delete(`/boards/${board.id}/members/${bob.id}`)
      .set(aliceHeader)
      .expect(200)

    expect((await bobRemoved).data).toEqual({ boardId: board.id })
    const bobSocketId = bobSocket.socket.id
    if (!bobSocketId) {
      throw new Error('Bob socket is not connected')
    }
    await waitForSocketToLeave(gateway, `board:${board.id}`, bobSocketId)

    const boardSockets = await gateway.server
      .in(`board:${board.id}`)
      .fetchSockets()
    expect(boardSockets.map((socket) => socket.id)).toContain(
      aliceSocket.socket.id,
    )
    expect(boardSockets.map((socket) => socket.id)).not.toContain(bobSocketId)
  })
})
