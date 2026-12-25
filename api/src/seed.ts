import './config/env'
import * as bcrypt from 'bcryptjs'
import { BoardColumnEntity } from './boards/entities/board-column.entity'
import { BoardMemberEntity } from './boards/entities/board-member.entity'
import { BoardEntity } from './boards/entities/board.entity'
import { TaskEntity } from './boards/entities/task.entity'
import { initialPositions } from './boards/shared/position'
import { AppDataSource } from './database/data-source'
import { UserEntity } from './users/user.entity'

async function ensureUser(
  username: string,
  fullName: string,
  now: string,
): Promise<number> {
  const users = AppDataSource.getRepository(UserEntity)
  const existing = await users.findOne({ where: { username } })

  if (existing) {
    return existing.id
  }

  const password = await bcrypt.hash('password123', 10)
  const user = await users.save(
    users.create({
      username,
      password,
      fullName,
      createdAt: now,
    }),
  )

  return user.id
}

async function main() {
  await AppDataSource.initialize()

  try {
    const now = new Date().toISOString()
    const aliceId = await ensureUser('alice', 'Alice Nguyen', now)
    const bobId = await ensureUser('bob', 'Bob Tran', now)
    const carolId = await ensureUser('carol', 'Carol Le', now)

    const boards = AppDataSource.getRepository(BoardEntity)
    const existingBoard = await boards.findOne({
      where: { ownerId: aliceId, name: 'Demo Board' },
    })

    if (existingBoard) {
      console.log('Seed data already exists. Board id:', existingBoard.id)
      return
    }

    const boardId = await AppDataSource.transaction(async (manager) => {
      const board = await manager.getRepository(BoardEntity).save(
        manager.getRepository(BoardEntity).create({
          name: 'Demo Board',
          ownerId: aliceId,
          columnsVersion: 1,
          createdAt: now,
          updatedAt: now,
        }),
      )

      const members = manager.getRepository(BoardMemberEntity)
      await members.save([
        { boardId: board.id, userId: aliceId, role: 'owner', joinedAt: now },
        { boardId: board.id, userId: bobId, role: 'member', joinedAt: now },
        { boardId: board.id, userId: carolId, role: 'member', joinedAt: now },
      ])

      const columns = manager.getRepository(BoardColumnEntity)
      const columnPositions = initialPositions(3)
      const todo = await columns.save(
        columns.create({
          boardId: board.id,
          title: 'Todo',
          position: columnPositions[0],
          createdAt: now,
        }),
      )
      const doing = await columns.save(
        columns.create({
          boardId: board.id,
          title: 'Doing',
          position: columnPositions[1],
          createdAt: now,
        }),
      )
      await columns.save(
        columns.create({
          boardId: board.id,
          title: 'Done',
          position: columnPositions[2],
          createdAt: now,
        }),
      )

      const tasks = manager.getRepository(TaskEntity)
      const todoPositions = initialPositions(2)
      const doingPositions = initialPositions(1)
      await tasks.save([
        tasks.create({
          columnId: todo.id,
          title: 'Set up project',
          description: 'Backend, frontend and socket are ready.',
          position: todoPositions[0],
          version: 1,
          createdAt: now,
          updatedAt: now,
        }),
        tasks.create({
          columnId: todo.id,
          title: 'Invite teammates',
          description: 'Open the board and invite Bob or Carol.',
          position: todoPositions[1],
          version: 1,
          createdAt: now,
          updatedAt: now,
        }),
        tasks.create({
          columnId: doing.id,
          title: 'Build board UI',
          description: 'Drag tasks between columns.',
          position: doingPositions[0],
          version: 1,
          createdAt: now,
          updatedAt: now,
        }),
      ])

      return board.id
    })

    console.log('Seed data created.')
    console.log('Board id:', boardId)
    console.log('Users: alice / bob / carol')
    console.log('Password: password123')
  } finally {
    await AppDataSource.destroy()
  }
}

void main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
