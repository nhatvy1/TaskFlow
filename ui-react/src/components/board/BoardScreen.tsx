import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { DragEndEvent, DragOverEvent } from '@dnd-kit/react'
import { api } from '@/lib/api'
import { AppHeader } from '@/components/layout/app-header'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { PromptDialog } from '@/components/ui/prompt-dialog'
import { Toast } from '@/components/ui/toast'
import { BoardCanvas } from './board-canvas'
import { ShareDialog } from './share-dialog'
import { TaskDialog } from './TaskDialog'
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
  parseTaskId,
  planColumnMove,
  planTaskMove,
} from '@/lib/board'
import { getErrorMessage, isConflictError } from '@/lib/errors'
import type {
  BoardColumn as BoardColumnType,
  BoardDetail,
  BoardMember,
  BoardSummary,
  BoardTask,
  MoveTaskResult,
} from '@/lib/types'
import { useBoardRealtime } from '@/hooks/useRealtime'
import { useAuth } from '@/providers/AuthProvider'

type TaskDialogState =
  { mode: 'create'; columnId: number } | { mode: 'edit'; task: BoardTask }

type BoardDialog =
  | { type: 'rename-board' }
  | { type: 'delete-board' }
  | { type: 'rename-column'; column: BoardColumnType }
  | { type: 'delete-column'; column: BoardColumnType }
  | { type: 'delete-task'; task: BoardTask }
  | { type: 'remove-member'; member: BoardMember }
  | null

interface BoardScreenProps {
  boardId: number
}

export function BoardScreen({ boardId }: BoardScreenProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, token, isReady, logout } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [dialog, setDialog] = useState<BoardDialog>(null)
  const [addingColumn, setAddingColumn] = useState(false)
  const [columnTitle, setColumnTitle] = useState('')
  const [taskDialog, setTaskDialog] = useState<TaskDialogState | null>(null)
  const [taskError, setTaskError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const dragSnapshot = useRef<BoardDetail | null>(null)

  useEffect(() => {
    if (isReady && !user) {
      navigate('/login', { replace: true })
    }
  }, [isReady, navigate, user])

  useEffect(() => {
    if (!toast) {
      return
    }

    const timer = window.setTimeout(() => setToast(null), 6000)

    return () => {
      window.clearTimeout(timer)
    }
  }, [toast])

  const boardQuery = useQuery({
    queryKey: ['boards', boardId],
    queryFn: async () => {
      const { data } = await api.get<BoardDetail>(`/boards/${boardId}`)
      return data
    },
    enabled: Boolean(user) && Number.isInteger(boardId),
    retry: false,
  })

  const connectionStatus = useBoardRealtime(boardId, token)
  const board = boardQuery.data

  function refreshBoard() {
    void queryClient.invalidateQueries({ queryKey: ['boards', boardId] })
    void queryClient.invalidateQueries({ queryKey: ['boards'], exact: true })
  }

  function patchBoard(update: (current: BoardDetail) => BoardDetail | null) {
    queryClient.setQueryData<BoardDetail>(['boards', boardId], (current) => {
      if (!current) {
        return current
      }

      return update(current) ?? current
    })
  }

  function patchBoardSummary(update: (current: BoardSummary) => BoardSummary) {
    queryClient.setQueryData<BoardSummary[]>(['boards'], (boards) =>
      boards?.map((item) => (item.id === boardId ? update(item) : item)),
    )
  }

  const renameBoard = useMutation({
    mutationFn: async (name: string) => {
      const { data } = await api.patch<BoardSummary>(`/boards/${boardId}`, {
        name,
      })
      return data
    },
    onSuccess: (summary) => {
      patchBoard((current) => applyBoardSummary(current, summary))
      patchBoardSummary((current) => ({
        ...current,
        name: summary.name,
        updatedAt: summary.updatedAt,
      }))
    },
    onError: (err) => setError(getErrorMessage(err, 'Could not rename board.')),
  })

  const deleteBoard = useMutation({
    mutationFn: async () => {
      await api.delete(`/boards/${boardId}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['boards'] })
      navigate('/workspace/personal', { replace: true })
    },
    onError: (err) => setError(getErrorMessage(err, 'Could not delete board.')),
  })

  const addMember = useMutation({
    mutationFn: async (username: string) => {
      const { data } = await api.post<BoardMember>(
        `/boards/${boardId}/members`,
        { username },
      )
      return data
    },
    onSuccess: (member) => {
      setError(null)
      patchBoard((current) => applyMemberAdded(current, member))
    },
    onError: (err) =>
      setError(getErrorMessage(err, 'Could not invite that user.')),
  })

  const removeMember = useMutation({
    mutationFn: async (memberId: number) => {
      const { data } = await api.delete<{ userId: number }>(
        `/boards/${boardId}/members/${memberId}`,
      )
      return data.userId
    },
    onSuccess: (memberId) => {
      setError(null)
      patchBoard((current) => applyMemberRemoved(current, memberId))
    },
    onError: (err) =>
      setError(getErrorMessage(err, 'Could not remove that member.')),
  })

  const createColumn = useMutation({
    mutationFn: async (title: string) => {
      const { data } = await api.post<BoardColumnType>(
        `/boards/${boardId}/columns`,
        { title },
      )
      return data
    },
    onSuccess: (column) => {
      setColumnTitle('')
      setAddingColumn(false)
      setError(null)
      patchBoard((current) => applyColumnUpsert(current, column))
    },
    onError: (err) =>
      setError(getErrorMessage(err, 'Could not create the column.')),
  })

  const renameColumn = useMutation({
    mutationFn: async (input: { columnId: number; title: string }) => {
      const { data } = await api.patch<BoardColumnType>(
        `/columns/${input.columnId}`,
        { title: input.title },
      )
      return data
    },
    onSuccess: (column) => {
      setError(null)
      patchBoard((current) => applyColumnUpsert(current, column))
    },
    onError: (err) =>
      setError(getErrorMessage(err, 'Could not rename the column.')),
  })

  const deleteColumn = useMutation({
    mutationFn: async (columnId: number) => {
      const { data } = await api.delete<{ columnId: number }>(
        `/columns/${columnId}`,
      )
      return data.columnId
    },
    onSuccess: (columnId) => {
      setError(null)
      patchBoard((current) => applyColumnRemoved(current, columnId))
    },
    onError: (err) =>
      setError(getErrorMessage(err, 'Could not delete the column.')),
  })

  const createTask = useMutation({
    mutationFn: async (input: {
      columnId: number
      title: string
      description: string
    }) => {
      const { data } = await api.post<BoardTask>(
        `/columns/${input.columnId}/tasks`,
        {
          title: input.title,
          description: input.description,
        },
      )
      return data
    },
    onSuccess: (task) => {
      setTaskDialog(null)
      setTaskError(null)
      patchBoard((current) => applyTaskUpsert(current, task))
    },
    onError: (err) => setTaskError(getErrorMessage(err, 'Could not add task.')),
  })

  const updateTask = useMutation({
    mutationFn: async (input: {
      taskId: number
      title: string
      description: string
    }) => {
      const { data } = await api.patch<BoardTask>(`/tasks/${input.taskId}`, {
        title: input.title,
        description: input.description,
      })
      return data
    },
    onSuccess: (task) => {
      setTaskDialog(null)
      setTaskError(null)
      patchBoard((current) => applyTaskUpsert(current, task))
    },
    onError: (err) =>
      setTaskError(getErrorMessage(err, 'Could not update task.')),
  })

  const deleteTask = useMutation({
    mutationFn: async (taskId: number) => {
      const { data } = await api.delete<{ taskId: number }>(`/tasks/${taskId}`)
      return data.taskId
    },
    onSuccess: (taskId) => {
      setError(null)
      patchBoard((current) => applyTaskRemoved(current, taskId))
    },
    onError: (err) =>
      setError(getErrorMessage(err, 'Could not delete the task.')),
  })

  const moveTask = useMutation({
    mutationFn: async (input: {
      taskId: number
      toColumnId: number
      toIndex: number
      expectedVersion: number
    }) => {
      const { data } = await api.post<MoveTaskResult>(
        `/tasks/${input.taskId}/move`,
        {
          toColumnId: input.toColumnId,
          toIndex: input.toIndex,
          expectedVersion: input.expectedVersion,
        },
      )
      return data
    },
    onSuccess: (result) => {
      patchBoard((current) => applyTaskMove(current, result))
    },
    onError: (err, input) => {
      if (isConflictError(err)) {
        console.warn('[board] task move version conflict', {
          taskId: input.taskId,
          expectedVersion: input.expectedVersion,
          toColumnId: input.toColumnId,
          toIndex: input.toIndex,
          message: getErrorMessage(err, 'Task version conflict.'),
        })
        setToast(
          getErrorMessage(
            err,
            'This task was changed by another user. The board has been refreshed.',
          ),
        )
        refreshBoard()
        return
      }

      setError(getErrorMessage(err, 'Could not move the task.'))
      refreshBoard()
    },
  })

  const reorderColumns = useMutation({
    mutationFn: async (input: {
      columnIds: number[]
      expectedVersion: number
    }) => {
      const { data } = await api.post<{
        columnIds: number[]
        columnsVersion: number
      }>(`/boards/${boardId}/columns/reorder`, input)
      return data
    },
    onSuccess: (result) => {
      patchBoard((current) =>
        applyColumnOrder(current, result.columnIds, result.columnsVersion),
      )
    },
    onError: (err, input) => {
      if (isConflictError(err)) {
        console.warn('[board] column reorder version conflict', {
          expectedVersion: input.expectedVersion,
          columnIds: input.columnIds,
          message: getErrorMessage(err, 'Column version conflict.'),
        })
        setToast(
          getErrorMessage(
            err,
            'The columns were changed by another user. The board has been refreshed.',
          ),
        )
        refreshBoard()
        return
      }

      setError(getErrorMessage(err, 'Could not reorder the columns.'))
      refreshBoard()
    },
  })

  function handleDragStart() {
    dragSnapshot.current =
      queryClient.getQueryData<BoardDetail>(['boards', boardId]) ?? null
  }

  function handleDragOver(event: DragOverEvent) {
    if (event.operation.source?.type !== 'task') {
      return
    }

    const current = queryClient.getQueryData<BoardDetail>(['boards', boardId])

    if (!current) {
      return
    }

    const plan = planTaskMove(current, event as unknown as DragEndEvent)

    if (plan) {
      queryClient.setQueryData<BoardDetail>(['boards', boardId], {
        ...current,
        columns: plan.columns,
      })
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const snapshot = dragSnapshot.current
    dragSnapshot.current = null

    if (event.canceled) {
      if (snapshot) {
        queryClient.setQueryData(['boards', boardId], snapshot)
      }
      return
    }

    const current = queryClient.getQueryData<BoardDetail>(['boards', boardId])
    const sourceType = event.operation.source?.type

    if (!current) {
      return
    }

    if (sourceType === 'column') {
      const plan = planColumnMove(current, event)
      if (!plan) {
        return
      }

      queryClient.setQueryData<BoardDetail>(['boards', boardId], {
        ...current,
        columns: plan.columns,
      })
      reorderColumns.mutate({
        columnIds: plan.columnIds,
        expectedVersion: current.columnsVersion,
      })
      return
    }

    if (sourceType === 'task') {
      const taskId = parseTaskId(event.operation.source?.id)

      if (!taskId) {
        return
      }

      const targetColumn = current.columns.find((column) =>
        column.tasks.some((task) => task.id === taskId),
      )

      if (!targetColumn) {
        return
      }

      const movedTask = targetColumn.tasks.find((task) => task.id === taskId)
      const toIndex = targetColumn.tasks.findIndex((task) => task.id === taskId)
      const originalColumn = snapshot?.columns.find((column) =>
        column.tasks.some((task) => task.id === taskId),
      )
      const originalIndex = originalColumn?.tasks.findIndex(
        (task) => task.id === taskId,
      )

      if (!movedTask) {
        return
      }

      if (originalColumn?.id === targetColumn.id && originalIndex === toIndex) {
        return
      }

      moveTask.mutate({
        taskId,
        toColumnId: targetColumn.id,
        toIndex,
        expectedVersion: movedTask.version,
      })
    }
  }

  function handleRenameBoard() {
    setDialog({ type: 'rename-board' })
  }

  function handleDeleteBoard() {
    setDialog({ type: 'delete-board' })
  }

  function handleRemoveMember(member: BoardMember) {
    if (member.role === 'owner') {
      return
    }

    setShareOpen(false)
    setDialog({ type: 'remove-member', member })
  }

  function handleRenameColumn(column: BoardColumnType) {
    setDialog({ type: 'rename-column', column })
  }

  function handleDeleteColumn(column: BoardColumnType) {
    setDialog({ type: 'delete-column', column })
  }

  function handleDeleteTask(task: BoardTask) {
    setDialog({ type: 'delete-task', task })
  }

  function handleMoveColumn(column: BoardColumnType, direction: -1 | 1) {
    if (!board) {
      return
    }

    const index = board.columns.findIndex((item) => item.id === column.id)
    const nextIndex = index + direction

    if (index < 0 || nextIndex < 0 || nextIndex >= board.columns.length) {
      return
    }

    const columns = [...board.columns]
    const [moved] = columns.splice(index, 1)
    columns.splice(nextIndex, 0, moved)

    queryClient.setQueryData<BoardDetail>(['boards', boardId], {
      ...board,
      columns,
    })
    reorderColumns.mutate({
      columnIds: columns.map((item) => item.id),
      expectedVersion: board.columnsVersion,
    })
  }

  function handleCreateColumn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = columnTitle.trim()

    if (!title) {
      setError('Give the column a title first.')
      return
    }

    setError(null)
    createColumn.mutate(title)
  }

  function handleTaskSubmit(input: { title: string; description: string }) {
    if (!taskDialog) {
      return
    }

    setTaskError(null)

    if (taskDialog.mode === 'create') {
      createTask.mutate({
        columnId: taskDialog.columnId,
        title: input.title,
        description: input.description,
      })
    } else {
      updateTask.mutate({
        taskId: taskDialog.task.id,
        title: input.title,
        description: input.description,
      })
    }
  }

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  if (!isReady || !user) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-canvas'>
        <span className='h-6 w-6 animate-spin rounded-full border-2 border-border border-t-accent' />
      </main>
    )
  }

  if (boardQuery.isLoading) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-canvas'>
        <span className='h-6 w-6 animate-spin rounded-full border-2 border-border border-t-accent' />
      </main>
    )
  }

  if (boardQuery.isError || !board) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-canvas px-4'>
        <div className='max-w-md rounded-2xl border border-border bg-surface p-7 text-center shadow-sm'>
          <p className='text-xs font-semibold uppercase tracking-[0.2em] text-text-muted'>
            Board unavailable
          </p>
          <h1 className='mt-2 text-xl font-semibold text-text'>
            This board may be private or no longer exists.
          </h1>
          <p className='mt-2 text-sm text-text-muted'>
            {getErrorMessage(
              boardQuery.error,
              'You do not have access to this board.',
            )}
          </p>
          <Button
            className='mt-5'
            onClick={() => navigate('/workspace/personal')}
          >
            Back to workspace
          </Button>
        </div>
      </main>
    )
  }

  const canManage = board.role === 'owner'

  return (
    <div className='flex h-dvh flex-col overflow-hidden bg-canvas'>
      <AppHeader
        workspace='Personal'
        title={board.name}
        role={board.role}
        members={board.members}
        connectionStatus={connectionStatus}
        onShare={() => setShareOpen(true)}
        menuItems={[
          ...(canManage
            ? [
                {
                  id: 'rename',
                  label: 'Rename board',
                  onSelect: handleRenameBoard,
                },
                {
                  id: 'delete',
                  label: 'Delete board',
                  tone: 'danger' as const,
                  onSelect: handleDeleteBoard,
                },
              ]
            : []),
          { id: 'sign-out', label: 'Sign out', onSelect: handleLogout },
        ]}
      />

      {error ? (
        <div className='mx-auto flex w-full max-w-[1600px] items-center justify-between gap-3 px-4 pt-3 sm:px-6'>
          <p className='flex-1 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger'>
            {error}
          </p>
          <Button variant='secondary' size='sm' onClick={() => setError(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}

      <BoardCanvas
        columns={board.columns}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onAddTask={(columnId) => {
          setTaskError(null)
          setTaskDialog({ mode: 'create', columnId })
        }}
        onEditTask={(task) => {
          setTaskError(null)
          setTaskDialog({ mode: 'edit', task })
        }}
        onDeleteTask={handleDeleteTask}
        onRenameColumn={handleRenameColumn}
        onDeleteColumn={handleDeleteColumn}
        onMoveColumn={handleMoveColumn}
        addingColumn={addingColumn}
        columnTitle={columnTitle}
        onColumnTitleChange={setColumnTitle}
        onStartAddColumn={() => setAddingColumn(true)}
        onCancelAddColumn={() => {
          setAddingColumn(false)
          setColumnTitle('')
        }}
        onCreateColumn={handleCreateColumn}
        createPending={createColumn.isPending}
      />

      <ShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        members={board.members}
        canManage={canManage}
        pending={addMember.isPending}
        onInvite={(username) => {
          setError(null)
          addMember.mutate(username)
        }}
        onRemove={handleRemoveMember}
      />

      {dialog?.type === 'rename-board' ? (
        <PromptDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setDialog(null)
            }
          }}
          title='Rename board'
          label='Board name'
          initialValue={board.name}
          pending={renameBoard.isPending}
          onSubmit={(name) => {
            renameBoard.mutate(name, {
              onSuccess: () => setDialog(null),
            })
          }}
        />
      ) : null}

      {dialog?.type === 'delete-board' ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setDialog(null)
            }
          }}
          title='Delete board?'
          description={`Delete "${board.name}" and all of its cards? This cannot be undone.`}
          pending={deleteBoard.isPending}
          onConfirm={() => deleteBoard.mutate()}
        />
      ) : null}

      {dialog?.type === 'rename-column' ? (
        <PromptDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setDialog(null)
            }
          }}
          title='Rename column'
          label='Column title'
          initialValue={dialog.column.title}
          pending={renameColumn.isPending}
          onSubmit={(title) => {
            renameColumn.mutate(
              { columnId: dialog.column.id, title },
              { onSuccess: () => setDialog(null) },
            )
          }}
        />
      ) : null}

      {dialog?.type === 'delete-column' ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setDialog(null)
            }
          }}
          title='Delete column?'
          description={`Delete "${dialog.column.title}" and all of its cards?`}
          pending={deleteColumn.isPending}
          onConfirm={() =>
            deleteColumn.mutate(dialog.column.id, {
              onSuccess: () => setDialog(null),
            })
          }
        />
      ) : null}

      {dialog?.type === 'delete-task' ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setDialog(null)
            }
          }}
          title='Delete card?'
          description={`Delete "${dialog.task.title}"? This cannot be undone.`}
          pending={deleteTask.isPending}
          onConfirm={() =>
            deleteTask.mutate(dialog.task.id, {
              onSuccess: () => setDialog(null),
            })
          }
        />
      ) : null}

      {dialog?.type === 'remove-member' ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setDialog(null)
            }
          }}
          title='Remove member?'
          description={`Remove @${dialog.member.username} from this board?`}
          confirmLabel='Remove'
          pending={removeMember.isPending}
          onConfirm={() =>
            removeMember.mutate(dialog.member.id, {
              onSuccess: () => setDialog(null),
            })
          }
        />
      ) : null}

      {taskDialog ? (
        <TaskDialog
          key={
            taskDialog.mode === 'create'
              ? `create-${taskDialog.columnId}`
              : `edit-${taskDialog.task.id}`
          }
          mode={taskDialog.mode}
          initialTitle={taskDialog.mode === 'edit' ? taskDialog.task.title : ''}
          initialDescription={
            taskDialog.mode === 'edit' ? taskDialog.task.description : ''
          }
          pending={createTask.isPending || updateTask.isPending}
          error={taskError}
          onClose={() => {
            setTaskDialog(null)
            setTaskError(null)
          }}
          onSubmit={handleTaskSubmit}
        />
      ) : null}

      {toast ? (
        <Toast
          title='Board changed'
          testId='board-conflict-toast'
          onDismiss={() => setToast(null)}
        >
          {toast}
        </Toast>
      ) : null}
    </div>
  )
}
