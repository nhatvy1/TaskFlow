import { move } from '@dnd-kit/helpers'
import type { DragEndEvent } from '@dnd-kit/react'
import type {
  BoardColumn,
  BoardDetail,
  BoardMember,
  BoardSummary,
  BoardTask,
  MoveTaskResult,
  TaskPositionUpdate,
  TasksReindexedPayload,
} from './types'

const taskPrefix = 'task-'
const columnPrefix = 'column-'

function taskKey(id: number) {
  return `${taskPrefix}${id}`
}

function columnKey(id: number) {
  return `${columnPrefix}${id}`
}

function parseId(value: string, prefix: string) {
  if (!value.startsWith(prefix)) {
    return null
  }

  const id = Number(value.slice(prefix.length))
  return Number.isInteger(id) && id > 0 ? id : null
}

export function parseTaskId(value: unknown) {
  return typeof value === 'string' ? parseId(value, taskPrefix) : null
}

function comparePosition(left: string, right: string) {
  return left < right ? -1 : left > right ? 1 : 0
}

function taskItems(board: BoardDetail) {
  return Object.fromEntries(
    board.columns.map((column) => [
      columnKey(column.id),
      column.tasks.map((task) => taskKey(task.id)),
    ]),
  )
}

export interface TaskMovePlan {
  columns: BoardColumn[]
  taskId: number
  toColumnId: number
  toIndex: number
}

export function planTaskMove(
  board: BoardDetail,
  event: DragEndEvent,
): TaskMovePlan | null {
  const sourceId = event.operation.source?.id

  if (typeof sourceId !== 'string') {
    return null
  }

  const taskId = parseId(sourceId, taskPrefix)

  if (!taskId) {
    return null
  }

  const items = taskItems(board)
  const nextItems = move(items, event)
  const tasks = new Map<number, BoardTask>()

  board.columns.forEach((column) => {
    column.tasks.forEach((task) => tasks.set(task.id, task))
  })

  let targetColumnId: number | null = null
  let toIndex = -1

  for (const column of board.columns) {
    const ids = nextItems[columnKey(column.id)] ?? []
    const index = ids.indexOf(sourceId)

    if (index !== -1) {
      targetColumnId = column.id
      toIndex = index
      break
    }
  }

  if (targetColumnId === null) {
    return null
  }

  const task = tasks.get(taskId)
  const sourceColumn = board.columns.find(
    (column) => column.id === task?.columnId,
  )

  if (!task || !sourceColumn) {
    return null
  }

  const sourceIndex = sourceColumn.tasks.findIndex((item) => item.id === taskId)

  if (sourceColumn.id === targetColumnId && sourceIndex === toIndex) {
    return null
  }

  const columns = board.columns.map((column) => {
    const ids = nextItems[columnKey(column.id)] ?? []
    const nextTasks: BoardTask[] = []

    ids.forEach((key) => {
      const id = parseId(key, taskPrefix)
      const matchingTask = id ? tasks.get(id) : undefined

      if (matchingTask) {
        nextTasks.push({
          ...matchingTask,
          columnId: column.id,
        })
      }
    })

    return {
      ...column,
      tasks: nextTasks,
    }
  })

  return {
    columns,
    taskId,
    toColumnId: targetColumnId,
    toIndex,
  }
}

export interface ColumnMovePlan {
  columns: BoardColumn[]
  columnIds: number[]
}

export function planColumnMove(
  board: BoardDetail,
  event: DragEndEvent,
): ColumnMovePlan | null {
  const sourceId = event.operation.source?.id

  if (typeof sourceId !== 'string') {
    return null
  }

  const sourceColumnId = parseId(sourceId, columnPrefix)

  if (!sourceColumnId) {
    return null
  }

  const currentOrder = board.columns.map((column) => columnKey(column.id))
  const nextOrder = move(currentOrder, event)

  if (nextOrder === currentOrder) {
    return null
  }

  const byId = new Map(board.columns.map((column) => [column.id, column]))
  const columnIds: number[] = []
  const columns: BoardColumn[] = []

  nextOrder.forEach((key) => {
    const id = parseId(key, columnPrefix)
    const column = id ? byId.get(id) : undefined

    if (column) {
      columnIds.push(column.id)
      columns.push({ ...column })
    }
  })

  if (columnIds.length !== board.columns.length) {
    return null
  }

  const unchanged = columnIds.every(
    (id, index) => id === board.columns[index]?.id,
  )

  return unchanged ? null : { columns, columnIds }
}

function sortColumns(columns: BoardColumn[]) {
  return [...columns].sort(
    (left, right) =>
      comparePosition(left.position, right.position) || left.id - right.id,
  )
}

function sortTasks(tasks: BoardTask[]) {
  return [...tasks].sort(
    (left, right) =>
      comparePosition(left.position, right.position) || left.id - right.id,
  )
}

function sortMembers(members: BoardMember[]) {
  return [...members].sort((left, right) => {
    if (left.role !== right.role) {
      return left.role === 'owner' ? -1 : 1
    }

    return left.username.localeCompare(right.username)
  })
}

export function applyBoardSummary(
  board: BoardDetail,
  summary: BoardSummary,
): BoardDetail {
  if (board.id !== summary.id) {
    return board
  }

  return {
    ...board,
    name: summary.name,
    ownerId: summary.ownerId,
    createdAt: summary.createdAt,
    updatedAt: summary.updatedAt,
  }
}

export function applyMemberAdded(
  board: BoardDetail,
  member: BoardMember,
): BoardDetail {
  if (board.members.some((item) => item.id === member.id)) {
    return board
  }

  return {
    ...board,
    members: sortMembers([...board.members, member]),
  }
}

export function applyMemberRemoved(
  board: BoardDetail,
  userId: number,
): BoardDetail {
  return {
    ...board,
    members: board.members.filter((member) => member.id !== userId),
  }
}

export function applyColumnUpsert(
  board: BoardDetail,
  column: BoardColumn,
): BoardDetail {
  const exists = board.columns.some((item) => item.id === column.id)
  const columns = exists
    ? board.columns.map((item) => (item.id === column.id ? column : item))
    : [...board.columns, column]

  return {
    ...board,
    columns: sortColumns(columns),
  }
}

export function applyColumnRemoved(
  board: BoardDetail,
  columnId: number,
): BoardDetail {
  return {
    ...board,
    columns: board.columns.filter((column) => column.id !== columnId),
  }
}

export function applyColumnOrder(
  board: BoardDetail,
  columnIds: number[],
  columnsVersion: number,
  positions?: TaskPositionUpdate[],
): BoardDetail | null {
  const byId = new Map(board.columns.map((column) => [column.id, column]))
  const positionById = new Map(
    (positions ?? []).map((item) => [item.id, item.position]),
  )
  const columns: BoardColumn[] = []

  for (const columnId of columnIds) {
    const column = byId.get(columnId)

    if (!column) {
      return null
    }

    const position = positionById.get(columnId)
    columns.push(position === undefined ? column : { ...column, position })
  }

  if (columns.length !== board.columns.length) {
    return null
  }

  return {
    ...board,
    columnsVersion,
    columns,
  }
}

export function applyTaskUpsert(
  board: BoardDetail,
  task: BoardTask,
): BoardDetail {
  return {
    ...board,
    columns: board.columns.map((column) => {
      const remaining = column.tasks.filter((item) => item.id !== task.id)

      if (column.id !== task.columnId) {
        return remaining.length === column.tasks.length
          ? column
          : { ...column, tasks: remaining }
      }

      return {
        ...column,
        tasks: sortTasks([...remaining, task]),
      }
    }),
  }
}

export function applyTaskRemoved(
  board: BoardDetail,
  taskId: number,
): BoardDetail {
  return {
    ...board,
    columns: board.columns.map((column) => {
      const tasks = column.tasks.filter((task) => task.id !== taskId)

      return tasks.length === column.tasks.length
        ? column
        : { ...column, tasks }
    }),
  }
}

export function applyTaskMove(
  board: BoardDetail,
  result: MoveTaskResult,
): BoardDetail | null {
  const tasks = new Map<number, BoardTask>()

  board.columns.forEach((column) => {
    column.tasks.forEach((task) => tasks.set(task.id, task))
  })
  tasks.set(result.task.id, result.task)

  for (const update of result.reindexed ?? []) {
    const existing = tasks.get(update.id)

    if (existing) {
      tasks.set(update.id, { ...existing, position: update.position })
    }
  }

  function orderedTasks(column: BoardColumn, taskIds: number[]) {
    const ordered: BoardTask[] = []

    for (const taskId of taskIds) {
      const task = tasks.get(taskId)

      if (!task) {
        return null
      }

      ordered.push({ ...task, columnId: column.id })
    }

    return ordered
  }

  const columns: BoardColumn[] = []

  for (const column of board.columns) {
    if (column.id === result.toColumnId) {
      const nextTasks = orderedTasks(column, result.targetTaskIds)

      if (!nextTasks) {
        return null
      }

      columns.push({ ...column, tasks: nextTasks })
      continue
    }

    if (column.id === result.fromColumnId) {
      const nextTasks = orderedTasks(column, result.sourceTaskIds)

      if (!nextTasks) {
        return null
      }

      columns.push({ ...column, tasks: nextTasks })
      continue
    }

    columns.push(column)
  }

  return {
    ...board,
    columns,
  }
}

export function applyTasksReindexed(
  board: BoardDetail,
  payload: TasksReindexedPayload,
): BoardDetail {
  const positionById = new Map(
    payload.positions.map((item) => [item.id, item.position]),
  )

  return {
    ...board,
    columns: board.columns.map((column) => {
      if (column.id !== payload.columnId) {
        return column
      }

      const tasks = column.tasks.map((task) => {
        const position = positionById.get(task.id)

        return position === undefined ? task : { ...task, position }
      })

      return {
        ...column,
        tasks: sortTasks(tasks),
      }
    }),
  }
}
