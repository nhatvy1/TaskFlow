import {
  ConflictException,
  ForbiddenException,
  INestApplication,
} from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { DataSource, EntityManager } from 'typeorm'
import { AppModule } from '../app.module'
import { databaseOptions, entities } from '../database/data-source'
import { InitialSchema1700000000000 } from '../database/migrations/1700000000000-InitialSchema'
import { CreateTableHealthCheck1793725003657 } from '../database/migrations/1793725003657-CreateTableHealthCheck'
import { ConvertPositionsToFractionalIndexing1798156800000 } from '../database/migrations/1798156800000-ConvertPositionsToFractionalIndexing'
import { UsersService } from '../users/users.service'
import { BoardAccessService } from './shared/board-access.service'
import { BoardsService } from './boards/boards.service'
import { ColumnsService } from './columns/columns.service'
import { RealtimeGateway } from './realtime/realtime.gateway'
import { positionBetween } from './shared/position'
import { TasksService } from './tasks/tasks.service'

async function prepareTestDatabase(): Promise<void> {
  const options = databaseOptions()
  if (options.type !== 'postgres') {
    throw new Error('Expected postgres options')
  }

  const database = String(options.database ?? '')
  if (database !== 'taskflow_test' && !database.endsWith('_test')) {
    throw new Error(`Refusing to use database "${database}" in tests`)
  }

  const dataSource = new DataSource({
    ...options,
    entities,
    migrations: [
      InitialSchema1700000000000,
      CreateTableHealthCheck1793725003657,
      ConvertPositionsToFractionalIndexing1798156800000,
    ],
    migrationsRun: false,
  })

  await dataSource.initialize()
  try {
    const tables = await dataSource.query<{ tablename: string }[]>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
    )
    for (const { tablename } of tables) {
      await dataSource.query(`DROP TABLE IF EXISTS "${tablename}" CASCADE`)
    }
    await dataSource.runMigrations()
  } finally {
    await dataSource.destroy()
  }
}

describe('Board domain services on PostgreSQL', () => {
  let app: INestApplication
  let dataSource: DataSource
  let usersService: UsersService
  let boardsService: BoardsService
  let columnsService: ColumnsService
  let tasksService: TasksService

  const realtime = {
    emitToBoard: jest.fn(),
    emitToUser: jest.fn(),
    evictUserFromBoard: jest.fn(),
  }

  beforeAll(async () => {
    await prepareTestDatabase()

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(RealtimeGateway)
      .useValue(realtime)
      .compile()

    app = moduleFixture.createNestApplication()
    await app.init()

    dataSource = app.get(DataSource)
    usersService = app.get(UsersService)
    boardsService = app.get(BoardsService)
    columnsService = app.get(ColumnsService)
    tasksService = app.get(TasksService)
  })

  beforeEach(async () => {
    jest.clearAllMocks()
    await dataSource.query(
      `TRUNCATE TABLE tasks, board_columns, board_members, boards, users, health_checks RESTART IDENTITY CASCADE`,
    )
  })

  afterAll(async () => {
    await app.close()
  })

  it('rejects duplicate usernames case-insensitively with 409', async () => {
    const alice = await usersService.create({
      username: 'Alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    expect(alice.username).toBe('Alice')

    await expect(
      usersService.create({
        username: 'alice',
        password: 'password123',
        fullName: 'Other Alice',
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    const found = await usersService.findByUsername('ALICE')
    expect(found?.id).toBe(alice.id)
  })

  it('returns memberCount as a number and preserves board shapes', async () => {
    const alice = await usersService.create({
      username: 'alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    const bob = await usersService.create({
      username: 'bob',
      password: 'password123',
      fullName: 'Bob Tran',
    })

    const board = await boardsService.create(alice.id, { name: 'Board' })
    expect(typeof board.memberCount).toBe('number')
    expect(board.memberCount).toBe(1)

    await boardsService.addMember(board.id, alice.id, { username: 'BOB' })

    await expect(
      boardsService.addMember(board.id, alice.id, { username: 'bob' }),
    ).rejects.toBeInstanceOf(ConflictException)

    const list = await boardsService.findAllForUser(alice.id)
    expect(list).toHaveLength(1)
    expect(typeof list[0].memberCount).toBe('number')
    expect(list[0].memberCount).toBe(2)

    const column = await columnsService.create(board.id, alice.id, {
      title: 'Todo',
    })
    const task = await tasksService.create(column.id, alice.id, {
      title: 'First task',
      description: 'Desc',
    })

    const detail = await boardsService.findByIdForUser(board.id, bob.id)
    expect(detail).toMatchObject({
      id: board.id,
      ownerId: alice.id,
      role: 'member',
      columnsVersion: 1,
    })
    expect(detail.members).toHaveLength(2)
    expect(detail.members[0]).toMatchObject({
      username: 'alice',
      fullName: 'Alice Nguyen',
      role: 'owner',
    })
    expect(typeof detail.members[0].joinedAt).toBe('string')
    expect(detail.columns).toHaveLength(1)
    expect(detail.columns[0]).toMatchObject({
      id: column.id,
      boardId: board.id,
      title: 'Todo',
    })
    expect(typeof detail.columns[0].position).toBe('string')
    expect(detail.columns[0].tasks).toHaveLength(1)
    expect(detail.columns[0].tasks[0]).toMatchObject({
      id: task.id,
      columnId: column.id,
      title: 'First task',
      description: 'Desc',
      version: 1,
    })
    expect(typeof detail.columns[0].tasks[0].position).toBe('string')
  })

  it('computes next positions and updates/reorders tasks and columns', async () => {
    const alice = await usersService.create({
      username: 'alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    const board = await boardsService.create(alice.id, { name: 'Board' })
    const todo = await columnsService.create(board.id, alice.id, {
      title: 'Todo',
    })
    const doing = await columnsService.create(board.id, alice.id, {
      title: 'Doing',
    })

    const first = await tasksService.create(todo.id, alice.id, {
      title: 'One',
    })
    const second = await tasksService.create(todo.id, alice.id, {
      title: 'Two',
    })
    expect(typeof first.position).toBe('string')
    expect(typeof second.position).toBe('string')
    expect(first.position < second.position).toBe(true)

    const moved = await tasksService.move(second.id, alice.id, {
      toColumnId: doing.id,
      toIndex: 0,
      expectedVersion: second.version,
    })
    expect(moved.task.columnId).toBe(doing.id)
    expect(typeof moved.task.position).toBe('string')
    expect(moved.task.version).toBe(2)
    expect(moved.sourceTaskIds).toEqual([first.id])
    expect(moved.targetTaskIds).toEqual([second.id])

    await expect(
      tasksService.move(second.id, alice.id, {
        toColumnId: doing.id,
        toIndex: 0,
        expectedVersion: 1,
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    const reordered = await columnsService.reorder(board.id, alice.id, {
      columnIds: [doing.id, todo.id],
      expectedVersion: 1,
    })
    expect(reordered).toMatchObject({
      columnIds: [doing.id, todo.id],
      columnsVersion: 2,
    })
    expect(reordered.positions.map((item) => item.id)).toEqual([
      doing.id,
      todo.id,
    ])
    expect(
      reordered.positions[0].position < reordered.positions[1].position,
    ).toBe(true)

    await expect(
      columnsService.reorder(board.id, alice.id, {
        columnIds: [todo.id, doing.id],
        expectedVersion: 1,
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    await columnsService.create(board.id, alice.id, { title: 'Done' })

    await expect(
      columnsService.reorder(board.id, alice.id, {
        columnIds: [todo.id, doing.id],
        expectedVersion: 2,
      }),
    ).rejects.toMatchObject({
      response: {
        code: 'COLUMN_SET_CONFLICT',
        columnsVersion: 2,
      },
    })
  })

  it('serializes concurrent task creation without duplicate positions', async () => {
    const alice = await usersService.create({
      username: 'alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    const board = await boardsService.create(alice.id, { name: 'Board' })
    const column = await columnsService.create(board.id, alice.id, {
      title: 'Todo',
    })

    const created = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        tasksService.create(column.id, alice.id, { title: `Task ${index}` }),
      ),
    )

    const positions = created
      .map((task) => task.position)
      .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))
    expect(new Set(positions).size).toBe(positions.length)
    expect(typeof positions[0]).toBe('string')

    const rows = await dataSource.query<{ position: string }[]>(
      `SELECT position FROM tasks WHERE column_id = $1 ORDER BY position COLLATE "C"`,
      [column.id],
    )
    expect(rows.map((row) => row.position)).toEqual(positions)
  })

  it('returns TASK_VERSION_CONFLICT for concurrent moves of the same task', async () => {
    const alice = await usersService.create({
      username: 'alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    const board = await boardsService.create(alice.id, { name: 'Board' })
    const todo = await columnsService.create(board.id, alice.id, {
      title: 'Todo',
    })
    const doing = await columnsService.create(board.id, alice.id, {
      title: 'Doing',
    })
    const task = await tasksService.create(todo.id, alice.id, {
      title: 'Race me',
    })

    const results = await Promise.allSettled([
      tasksService.move(task.id, alice.id, {
        toColumnId: todo.id,
        toIndex: 0,
        expectedVersion: task.version,
      }),
      tasksService.move(task.id, alice.id, {
        toColumnId: doing.id,
        toIndex: 0,
        expectedVersion: task.version,
      }),
    ])

    const fulfilled = results.filter((result) => result.status === 'fulfilled')
    const rejected = results.filter((result) => result.status === 'rejected')
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)

    const error = rejected[0].reason as ConflictException | undefined
    expect(error).toBeInstanceOf(ConflictException)
    expect(error?.getResponse()).toMatchObject({
      code: 'TASK_VERSION_CONFLICT',
    })

    const [row] = await dataSource.query<{ version: number }[]>(
      `SELECT version FROM tasks WHERE id = $1`,
      [task.id],
    )
    expect(row.version).toBe(2)
  })

  it('rejects concurrent duplicate member additions with 409', async () => {
    const alice = await usersService.create({
      username: 'alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    const bob = await usersService.create({
      username: 'bob',
      password: 'password123',
      fullName: 'Bob Tran',
    })
    const board = await boardsService.create(alice.id, { name: 'Board' })

    const results = await Promise.allSettled([
      boardsService.addMember(board.id, alice.id, { username: 'bob' }),
      boardsService.addMember(board.id, alice.id, { username: 'BOB' }),
    ])

    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1)
    const rejected = results.filter((result) => result.status === 'rejected')
    expect(rejected).toHaveLength(1)
    expect(rejected[0].reason).toBeInstanceOf(ConflictException)

    const members = await dataSource.query<{ user_id: number }[]>(
      `SELECT user_id FROM board_members WHERE board_id = $1`,
      [board.id],
    )
    expect(members.map((member) => member.user_id).sort()).toEqual(
      [alice.id, bob.id].sort(),
    )
  })

  it('evicts sockets from the board room on member removal and board deletion', async () => {
    const alice = await usersService.create({
      username: 'alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    const bob = await usersService.create({
      username: 'bob',
      password: 'password123',
      fullName: 'Bob Tran',
    })
    const carol = await usersService.create({
      username: 'carol',
      password: 'password123',
      fullName: 'Carol Le',
    })
    const board = await boardsService.create(alice.id, { name: 'Board' })

    await boardsService.addMember(board.id, alice.id, { username: 'bob' })
    await boardsService.addMember(board.id, alice.id, { username: 'carol' })
    jest.clearAllMocks()

    await expect(
      boardsService.removeMember(board.id, bob.id, carol.id),
    ).rejects.toBeInstanceOf(ForbiddenException)

    await boardsService.removeMember(board.id, alice.id, bob.id)
    expect(realtime.evictUserFromBoard).toHaveBeenCalledWith(bob.id, board.id)
    expect(realtime.emitToUser).toHaveBeenCalledWith(bob.id, 'board:removed', {
      boardId: board.id,
    })

    jest.clearAllMocks()

    await boardsService.remove(board.id, alice.id)
    expect(realtime.evictUserFromBoard).toHaveBeenCalledWith(alice.id, board.id)
    expect(realtime.evictUserFromBoard).toHaveBeenCalledWith(carol.id, board.id)
    expect(realtime.evictUserFromBoard).toHaveBeenCalledTimes(2)
  })

  it('checks membership inside the board transaction after locking', async () => {
    const alice = await usersService.create({
      username: 'alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    const board = await boardsService.create(alice.id, { name: 'Board' })
    const column = await columnsService.create(board.id, alice.id, {
      title: 'Todo',
    })
    const boardAccess = app.get(BoardAccessService)
    const assertMemberSpy = jest.spyOn(boardAccess, 'assertMember')

    await tasksService.create(column.id, alice.id, { title: 'Task' })

    const lastCall = assertMemberSpy.mock.calls.at(-1)
    expect(lastCall?.[0]).toBe(board.id)
    expect(lastCall?.[1]).toBe(alice.id)
    expect(lastCall?.[2]).toBeInstanceOf(EntityManager)
    assertMemberSpy.mockRestore()
  })

  it('moves tasks with a single position change and leaves existing keys intact', async () => {
    const alice = await usersService.create({
      username: 'alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    const board = await boardsService.create(alice.id, { name: 'Board' })
    const todo = await columnsService.create(board.id, alice.id, {
      title: 'Todo',
    })
    const doing = await columnsService.create(board.id, alice.id, {
      title: 'Doing',
    })

    const first = await tasksService.create(todo.id, alice.id, {
      title: 'First',
    })
    const second = await tasksService.create(todo.id, alice.id, {
      title: 'Second',
    })
    const third = await tasksService.create(todo.id, alice.id, {
      title: 'Third',
    })

    // Move the middle task to the end of the same column.
    const reordered = await tasksService.move(second.id, alice.id, {
      toColumnId: todo.id,
      toIndex: 2,
      expectedVersion: second.version,
    })
    expect(reordered.targetTaskIds).toEqual([first.id, third.id, second.id])
    expect(reordered.sourceTaskIds).toEqual([])
    expect(reordered.reindexed).toEqual([])
    expect(reordered.task.position > third.position).toBe(true)

    const detailAfterSameColumnMove = await boardsService.findByIdForUser(
      board.id,
      alice.id,
    )
    const todoAfterMove = detailAfterSameColumnMove.columns.find(
      (column) => column.id === todo.id,
    )
    expect(
      todoAfterMove?.tasks.find((task) => task.id === first.id)?.position,
    ).toBe(first.position)
    expect(
      todoAfterMove?.tasks.find((task) => task.id === third.id)?.position,
    ).toBe(third.position)

    // Move it to another column and delete it; neither action rewrites other rows.
    const moved = await tasksService.move(second.id, alice.id, {
      toColumnId: doing.id,
      toIndex: 0,
      expectedVersion: reordered.task.version,
    })
    expect(moved.sourceTaskIds).toEqual([first.id, third.id])
    expect(moved.reindexed).toEqual([])
    const detailAfterCrossColumnMove = await boardsService.findByIdForUser(
      board.id,
      alice.id,
    )
    const todoAfterCross = detailAfterCrossColumnMove.columns.find(
      (column) => column.id === todo.id,
    )
    expect(todoAfterCross?.tasks.map((task) => task.position)).toEqual([
      first.position,
      third.position,
    ])

    await tasksService.remove(second.id, alice.id)
    await columnsService.remove(doing.id, alice.id)
    const detailAfterDelete = await boardsService.findByIdForUser(
      board.id,
      alice.id,
    )
    expect(detailAfterDelete.columns.map((column) => column.id)).toEqual([
      todo.id,
    ])
    expect(
      detailAfterDelete.columns[0].tasks.map((task) => task.position),
    ).toEqual([first.position, third.position])
  })

  it('rebalances a column when a generated key grows past the threshold', async () => {
    const alice = await usersService.create({
      username: 'alice',
      password: 'password123',
      fullName: 'Alice Nguyen',
    })
    const board = await boardsService.create(alice.id, { name: 'Board' })
    const column = await columnsService.create(board.id, alice.id, {
      title: 'Todo',
    })
    const now = new Date().toISOString()
    let longPosition = positionBetween('a0', 'a1')
    while (longPosition.length <= 64) {
      longPosition = positionBetween('a0', longPosition)
    }

    const inserted = await dataSource.query<{ id: number; title: string }[]>(
      `INSERT INTO tasks (column_id, title, description, position, version, created_at, updated_at)
       VALUES
         ($1, 'First', NULL, 'a0', 1, $2, $2),
         ($1, 'Second', NULL, $3, 1, $2, $2),
         ($1, 'Third', NULL, 'a1', 1, $2, $2)
       RETURNING id, title`,
      [column.id, now, longPosition],
    )
    const firstId = inserted.find((task) => task.title === 'First')!.id
    const secondId = inserted.find((task) => task.title === 'Second')!.id
    const thirdId = inserted.find((task) => task.title === 'Third')!.id
    jest.clearAllMocks()

    const moved = await tasksService.move(thirdId, alice.id, {
      toColumnId: column.id,
      toIndex: 1,
      expectedVersion: 1,
    })

    expect(moved.reindexed).toHaveLength(3)
    expect(moved.targetTaskIds).toEqual([firstId, thirdId, secondId])
    for (const item of moved.reindexed) {
      expect(item.position.length).toBeLessThanOrEqual(64)
    }
    expect(moved.task.position).toBe(
      moved.reindexed.find((item) => item.id === thirdId)?.position,
    )
    expect(realtime.emitToBoard).toHaveBeenCalledWith(
      board.id,
      'tasks:reindexed',
      {
        columnId: column.id,
        positions: moved.reindexed,
      },
    )
  })
})
