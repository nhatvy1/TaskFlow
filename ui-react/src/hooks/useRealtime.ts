import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import {
  applyBoardSummary,
  applyColumnOrder,
  applyColumnRemoved,
  applyColumnUpsert,
  applyMemberAdded,
  applyMemberRemoved,
  applyTaskMove,
  applyTaskRemoved,
  applyTaskUpsert,
  applyTasksReindexed,
} from '@/lib/board'
import { API_URL } from '@/lib/api'
import type {
  BoardColumn,
  BoardDetail,
  BoardMember,
  BoardSummary,
  BoardTask,
  ColumnReorderResult,
  MoveTaskResult,
  SocketEnvelope,
  TasksReindexedPayload,
} from '@/lib/types'

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected'

const userBoardEvents = [
  'board:created',
  'board:invited',
  'board:deleted',
  'board:removed',
]

export function useBoardsRealtime(token: string | null) {
  const queryClient = useQueryClient()
  const [liveStatus, setLiveStatus] = useState<ConnectionStatus>('connecting')

  useEffect(() => {
    if (!token) {
      return
    }

    const socket = io(`${API_URL}/boards`, {
      auth: { token },
      transports: ['websocket'],
    })

    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: ['boards'] })
      void queryClient.invalidateQueries({ queryKey: ['workspace'] })
    }

    socket.on('connect', () => setLiveStatus('connected'))
    socket.on('disconnect', () => setLiveStatus('disconnected'))
    socket.on('connect_error', () => setLiveStatus('disconnected'))

    userBoardEvents.forEach((event) => socket.on(event, refresh))

    return () => {
      socket.disconnect()
    }
  }, [queryClient, token])

  return token ? liveStatus : 'disconnected'
}

export function useBoardRealtime(boardId: number, token: string | null) {
  const queryClient = useQueryClient()
  const [liveStatus, setLiveStatus] = useState<ConnectionStatus>('connecting')
  const active = Boolean(token) && Number.isInteger(boardId)

  useEffect(() => {
    if (!token || !Number.isInteger(boardId)) {
      return
    }

    const socket = io(`${API_URL}/boards`, {
      auth: { token },
      transports: ['websocket'],
    })

    const seenEvents = new Set<string>()

    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: ['boards', boardId] })
      void queryClient.invalidateQueries({
        queryKey: ['boards'],
        exact: true,
      })
      void queryClient.invalidateQueries({ queryKey: ['workspace'] })
    }

    const patchBoard = (update: (board: BoardDetail) => BoardDetail | null) => {
      const current = queryClient.getQueryData<BoardDetail>(['boards', boardId])

      if (!current) {
        refresh()
        return
      }

      const next = update(current)

      if (next) {
        queryClient.setQueryData<BoardDetail>(['boards', boardId], next)
      } else {
        refresh()
      }
    }

    const patchBoardSummary = (
      update: (board: BoardSummary) => BoardSummary,
    ) => {
      queryClient.setQueryData<BoardSummary[]>(['boards'], (boards) =>
        boards?.map((board) => (board.id === boardId ? update(board) : board)),
      )
    }

    const touchBoardSummary = (occurredAt: string) => {
      patchBoardSummary((board) => ({ ...board, updatedAt: occurredAt }))
    }

    const listen = <T>(
      event: string,
      apply: (data: T, envelope: SocketEnvelope<T>) => void,
    ) => {
      socket.on(event, (envelope: SocketEnvelope<T>) => {
        const eventId = envelope?.eventId

        if (typeof eventId === 'string') {
          if (seenEvents.has(eventId)) {
            return
          }

          if (seenEvents.size >= 500) {
            seenEvents.clear()
          }

          seenEvents.add(eventId)
        }

        apply(envelope?.data, envelope)
      })
    }

    socket.on('connect', () => {
      setLiveStatus('connected')
      socket.emit('board:join', { boardId })
    })
    socket.on('disconnect', () => setLiveStatus('disconnected'))
    socket.on('connect_error', () => setLiveStatus('disconnected'))

    listen<BoardSummary>('board:updated', (summary, envelope) => {
      patchBoard((board) => applyBoardSummary(board, summary))
      patchBoardSummary((board) => ({
        ...board,
        name: summary.name,
        updatedAt: envelope.occurredAt,
      }))
    })
    listen<BoardMember>('member:added', (member, envelope) => {
      patchBoard((board) => applyMemberAdded(board, member))
      patchBoardSummary((board) => ({
        ...board,
        memberCount: board.memberCount + 1,
        updatedAt: envelope.occurredAt,
      }))
    })
    listen<{ userId: number }>('member:removed', ({ userId }, envelope) => {
      patchBoard((board) => applyMemberRemoved(board, userId))
      patchBoardSummary((board) => ({
        ...board,
        memberCount: Math.max(0, board.memberCount - 1),
        updatedAt: envelope.occurredAt,
      }))
    })
    listen<BoardColumn>('column:created', (column, envelope) => {
      patchBoard((board) => applyColumnUpsert(board, column))
      touchBoardSummary(envelope.occurredAt)
    })
    listen<BoardColumn>('column:updated', (column, envelope) => {
      patchBoard((board) => applyColumnUpsert(board, column))
      touchBoardSummary(envelope.occurredAt)
    })
    listen<{ columnId: number }>('column:deleted', ({ columnId }, envelope) => {
      patchBoard((board) => applyColumnRemoved(board, columnId))
      touchBoardSummary(envelope.occurredAt)
    })
    listen<ColumnReorderResult>(
      'column:reordered',
      ({ columnIds, columnsVersion, positions }, envelope) => {
        patchBoard((board) =>
          applyColumnOrder(board, columnIds, columnsVersion, positions),
        )
        touchBoardSummary(envelope.occurredAt)
      },
    )
    listen<BoardTask>('task:created', (task, envelope) => {
      patchBoard((board) => applyTaskUpsert(board, task))
      touchBoardSummary(envelope.occurredAt)
    })
    listen<BoardTask>('task:updated', (task, envelope) => {
      patchBoard((board) => applyTaskUpsert(board, task))
      touchBoardSummary(envelope.occurredAt)
    })
    listen<{ taskId: number }>('task:deleted', ({ taskId }, envelope) => {
      patchBoard((board) => applyTaskRemoved(board, taskId))
      touchBoardSummary(envelope.occurredAt)
    })
    listen<MoveTaskResult>('task:moved', (result, envelope) => {
      patchBoard((board) => applyTaskMove(board, result))
      touchBoardSummary(envelope.occurredAt)
    })
    listen<TasksReindexedPayload>('tasks:reindexed', (payload, envelope) => {
      patchBoard((board) => applyTasksReindexed(board, payload))
      touchBoardSummary(envelope.occurredAt)
    })
    userBoardEvents.forEach((event) => socket.on(event, refresh))

    return () => {
      socket.emit('board:leave', { boardId })
      socket.disconnect()
    }
  }, [boardId, queryClient, token])

  return active ? liveStatus : 'disconnected'
}
