import { describe, expect, it } from 'vitest'
import {
  applyColumnOrder,
  applyColumnRemoved,
  applyColumnUpsert,
  applyTaskMove,
  applyTaskUpsert,
  applyTasksReindexed,
} from './board'
import type { BoardColumn, BoardDetail, BoardTask } from './types'

function makeTask(id: number, columnId: number, position: string): BoardTask {
  return {
    id,
    columnId,
    title: `Task ${id}`,
    description: null,
    position,
    version: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function makeColumn(
  id: number,
  position: string,
  tasks: BoardTask[] = [],
): BoardColumn {
  return {
    id,
    boardId: 1,
    title: `Column ${id}`,
    position,
    tasks,
  }
}

function makeBoard(columns: BoardColumn[]): BoardDetail {
  return {
    id: 1,
    name: 'Board',
    ownerId: 1,
    role: 'owner',
    columnsVersion: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    members: [],
    columns,
  }
}

describe('fractional position board helpers', () => {
  it('sorts columns and tasks by ASCII position instead of numeric subtraction', () => {
    const board = makeBoard([makeColumn(1, 'a0'), makeColumn(2, 'Zz')])

    const updated = applyColumnUpsert(board, {
      ...makeColumn(1, 'a0'),
      title: 'Renamed',
    })

    expect(updated.columns.map((column) => column.id)).toEqual([2, 1])
    expect(updated.columns[1].title).toBe('Renamed')

    const withTasks = makeBoard([
      makeColumn(3, 'a0', [makeTask(10, 3, 'a1'), makeTask(11, 3, 'Zz')]),
    ])
    const afterUpsert = applyTaskUpsert(withTasks, makeTask(12, 3, 'a0V'))
    expect(afterUpsert.columns[0].tasks.map((task) => task.id)).toEqual([
      11, 12, 10,
    ])
  })

  it('reorders columns and applies returned positions', () => {
    const board = makeBoard([
      makeColumn(1, 'a0'),
      makeColumn(2, 'a1'),
      makeColumn(3, 'a2'),
    ])

    const reordered = applyColumnOrder(board, [3, 1, 2], 2, [
      { id: 3, position: 'a0' },
      { id: 1, position: 'a1' },
      { id: 2, position: 'a2' },
    ])

    expect(reordered?.columns.map((column) => column.id)).toEqual([3, 1, 2])
    expect(reordered?.columns.map((column) => column.position)).toEqual([
      'a0',
      'a1',
      'a2',
    ])
    expect(reordered?.columnsVersion).toBe(2)

    const preview = applyColumnOrder(board, [3, 1, 2], 1)
    expect(preview?.columns.map((column) => column.position)).toEqual([
      'a2',
      'a0',
      'a1',
    ])
  })

  it('keeps remaining column positions when deleting a column', () => {
    const board = makeBoard([
      makeColumn(1, 'a0'),
      makeColumn(2, 'a1'),
      makeColumn(3, 'a2'),
    ])

    const afterDelete = applyColumnRemoved(board, 2)

    expect(afterDelete.columns.map((column) => column.id)).toEqual([1, 3])
    expect(afterDelete.columns.map((column) => column.position)).toEqual([
      'a0',
      'a2',
    ])
  })

  it('applies a task move without renumbering neighboring tasks', () => {
    const first = makeTask(1, 1, 'a0')
    const moved = { ...makeTask(2, 1, 'a1'), version: 2 }
    const other = makeTask(3, 2, 'a0')
    const board = makeBoard([
      makeColumn(1, 'a0', [first, makeTask(2, 1, 'a1')]),
      makeColumn(2, 'a1', [other]),
    ])

    const result = applyTaskMove(board, {
      task: { ...moved, columnId: 2, position: 'Zz' },
      fromColumnId: 1,
      toColumnId: 2,
      sourceTaskIds: [1],
      targetTaskIds: [2, 3],
      reindexed: [],
    })

    expect(result?.columns[0].tasks).toEqual([first])
    expect(result?.columns[1].tasks.map((task) => task.id)).toEqual([2, 3])
    expect(result?.columns[1].tasks.map((task) => task.position)).toEqual([
      'Zz',
      'a0',
    ])
  })

  it('applies reindexed positions returned with a move', () => {
    const first = makeTask(1, 1, 'a0')
    const second = makeTask(2, 1, 'a1')
    const board = makeBoard([makeColumn(1, 'a0', [first, second])])

    const result = applyTaskMove(board, {
      task: { ...second, position: 'a0V', version: 2 },
      fromColumnId: 1,
      toColumnId: 1,
      sourceTaskIds: [],
      targetTaskIds: [1, 2],
      reindexed: [
        { id: 1, position: 'a0' },
        { id: 2, position: 'a1' },
      ],
    })

    expect(result?.columns[0].tasks.map((task) => task.position)).toEqual([
      'a0',
      'a1',
    ])
  })

  it('updates positions from a tasks:reindexed payload and sorts the column', () => {
    const board = makeBoard([
      makeColumn(1, 'a0', [
        makeTask(1, 1, 'a0' + 'V'.repeat(70)),
        makeTask(2, 1, 'a1'),
      ]),
    ])

    const reindexed = applyTasksReindexed(board, {
      columnId: 1,
      positions: [
        { id: 1, position: 'a0' },
        { id: 2, position: 'a1' },
      ],
    })

    expect(reindexed.columns[0].tasks.map((task) => task.position)).toEqual([
      'a0',
      'a1',
    ])
  })
})
