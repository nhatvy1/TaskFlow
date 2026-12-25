import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import type { DragEndEvent, DragOverEvent } from '@dnd-kit/react'
import { api } from '@/lib/api'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { LanguageToggle } from '@/components/layout/language-toggle'
import { AvatarGroup } from '@/components/ui/avatar'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import {
  BellIcon,
  CheckIcon,
  ChevronRightIcon,
  KanbanIcon,
  LayoutGridIcon,
  MenuIcon,
  MoreHorizontalIcon,
  PanelLeftIcon,
  ShareIcon,
  XIcon,
} from '@/components/ui/icons'
import { Menu } from '@/components/ui/menu'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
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
  ColumnReorderResult,
  MoveTaskResult,
} from '@/lib/types'
import { useBoardRealtime } from '@/hooks/useRealtime'
import { useAuth } from '@/providers/AuthProvider'

type TaskDialogState =
  { mode: 'create'; columnId: number } | { mode: 'edit'; task: BoardTask }

type BoardDialog =
  | { type: 'delete-board' }
  | { type: 'delete-column'; column: BoardColumnType }
  | { type: 'delete-task'; task: BoardTask }
  | { type: 'remove-member'; member: BoardMember }
  | null

interface BoardScreenProps {
  boardId: number
}

export function BoardScreen({ boardId }: BoardScreenProps) {
  const { t } = useTranslation('board')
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
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [editingBoardName, setEditingBoardName] = useState(false)
  const [boardNameDraft, setBoardNameDraft] = useState('')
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
    onError: (err) => setError(getErrorMessage(err, t('errors.renameBoard'))),
  })

  const deleteBoard = useMutation({
    mutationFn: async () => {
      await api.delete(`/boards/${boardId}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['boards'] })
      navigate('/workspace/personal', { replace: true })
    },
    onError: (err) => setError(getErrorMessage(err, t('errors.deleteBoard'))),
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
    onError: (err) => setError(getErrorMessage(err, t('errors.inviteUser'))),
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
    onError: (err) => setError(getErrorMessage(err, t('errors.removeMember'))),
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
    onError: (err) => setError(getErrorMessage(err, t('errors.createColumn'))),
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
    onError: (err) => setError(getErrorMessage(err, t('errors.deleteColumn'))),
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
      setTaskError(getErrorMessage(err, t('errors.updateTask'))),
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
    onError: (err) => setError(getErrorMessage(err, t('errors.deleteTask'))),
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
          message: getErrorMessage(err, t('errors.taskVersionConflict')),
        })
        setToast(getErrorMessage(err, t('errors.taskConflict')))
        refreshBoard()
        return
      }

      setError(getErrorMessage(err, t('errors.moveTask')))
      refreshBoard()
    },
  })

  const reorderColumns = useMutation({
    mutationFn: async (input: {
      columnIds: number[]
      expectedVersion: number
    }) => {
      const { data } = await api.post<ColumnReorderResult>(
        `/boards/${boardId}/columns/reorder`,
        input,
      )
      return data
    },
    onSuccess: (result) => {
      patchBoard((current) =>
        applyColumnOrder(
          current,
          result.columnIds,
          result.columnsVersion,
          result.positions,
        ),
      )
    },
    onError: (err, input) => {
      if (isConflictError(err)) {
        console.warn('[board] column reorder version conflict', {
          expectedVersion: input.expectedVersion,
          columnIds: input.columnIds,
          message: getErrorMessage(err, t('errors.columnVersionConflict')),
        })
        setToast(getErrorMessage(err, t('errors.columnConflict')))
        refreshBoard()
        return
      }

      setError(getErrorMessage(err, t('errors.reorderColumns')))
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

  function startEditingBoardName() {
    setBoardNameDraft(board?.name ?? '')
    setEditingBoardName(true)
    setError(null)
  }

  function cancelEditingBoardName() {
    setEditingBoardName(false)
    setBoardNameDraft('')
    setError(null)
  }

  function handleRenameBoard() {
    startEditingBoardName()
  }

  function handleBoardNameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = boardNameDraft.trim()

    if (!name) {
      setError(t('validation.boardNameRequired'))
      return
    }

    if (name.length > 80) {
      setError(t('validation.boardNameMax', { max: 80 }))
      return
    }

    if (name === board?.name) {
      setEditingBoardName(false)
      setError(null)
      return
    }

    setError(null)
    renameBoard.mutate(name, {
      onSuccess: () => {
        setEditingBoardName(false)
      },
    })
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

  async function handleRenameColumn(
    column: BoardColumnType,
    title: string,
  ): Promise<boolean> {
    try {
      await renameColumn.mutateAsync({ columnId: column.id, title })
      setError(null)
      return true
    } catch (err) {
      setError(getErrorMessage(err, t('errors.renameColumn')))
      return false
    }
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
      setError(t('validation.columnTitleRequired'))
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

  async function handleQuickAddTask(columnId: number, title: string) {
    try {
      await createTask.mutateAsync({
        columnId,
        title,
        description: '',
      })
      return { ok: true }
    } catch (err) {
      return {
        ok: false,
        error: getErrorMessage(err, t('errors.addTask')),
      }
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
        <div className='w-full max-w-md rounded-[16px] border border-border bg-surface p-7 text-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]'>
          <p className='font-display text-2xl font-semibold tracking-tight text-text'>
            {t('errors.unavailableTitle')}
          </p>
          <h1 className='mt-2 text-xl font-semibold text-text'>
            {t('errors.unavailableDescription')}
          </h1>
          <p className='mt-2 text-sm text-text-muted'>
            {getErrorMessage(boardQuery.error, t('errors.noAccess'))}
          </p>
          <Button
            className='mt-5'
            onClick={() => navigate('/workspace/personal')}
          >
            {t('actions.backToWorkspace')}
          </Button>
        </div>
      </main>
    )
  }

  const canManage = board.role === 'owner'
  const totalTasks = board.columns.reduce(
    (sum, column) => sum + column.tasks.length,
    0,
  )
  const userInitial = (user.fullName ?? user.username ?? 'U')
    .charAt(0)
    .toUpperCase()

  const menuItems = [
    ...(canManage
      ? [
          {
            id: 'rename',
            label: t('menu.renameBoard'),
            onSelect: handleRenameBoard,
          },
          {
            id: 'delete',
            label: t('menu.deleteBoard'),
            tone: 'danger' as const,
            onSelect: handleDeleteBoard,
          },
        ]
      : []),
    { id: 'sign-out', label: t('actions.signOut'), onSelect: handleLogout },
  ]

  return (
    <div className='flex h-dvh overflow-hidden bg-canvas'>
      {sidebarOpen ? (
        <aside className='fixed inset-y-3 left-3 z-30 hidden w-[260px] lg:block'>
          <AppSidebar onCollapse={() => setSidebarOpen(false)} />
        </aside>
      ) : null}

      {mobileOpen ? (
        <div className='fixed inset-0 z-40 lg:hidden'>
          <button
            type='button'
            aria-label={t('aria.closeNavigationMenu')}
            className='absolute inset-0 bg-black/30 backdrop-blur-[2px]'
            onClick={() => setMobileOpen(false)}
          />
          <aside
            id='mobile-board-sidebar'
            className='absolute bottom-3 left-3 top-3'
          >
            <AppSidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div
        className={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col transition-[padding] duration-200',
          sidebarOpen && 'lg:pl-[272px]',
        )}
      >
        <div className='flex flex-col gap-2 px-4 pt-3 sm:px-6 lg:pe-7 lg:ps-6 lg:pt-4'>
          <div className='flex min-w-0 items-center gap-2'>
            <button
              type='button'
              aria-label={t('aria.openNavigationMenu')}
              aria-expanded={mobileOpen}
              aria-controls='mobile-board-sidebar'
              onClick={() => setMobileOpen(true)}
              className='grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 lg:hidden'
            >
              <MenuIcon className='h-4 w-4' />
            </button>
            {!sidebarOpen ? (
              <button
                type='button'
                aria-label={t('aria.openSidebar')}
                onClick={() => setSidebarOpen(true)}
                className='hidden h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 lg:grid'
              >
                <PanelLeftIcon className='h-4 w-4' />
              </button>
            ) : null}

            <nav
              aria-label={t('aria.breadcrumb')}
              className='flex min-w-0 items-center gap-1.5 overflow-hidden text-[13px] font-medium text-text'
            >
              <Link
                to='/workspaces'
                className='hidden shrink-0 items-center gap-1.5 rounded-lg transition hover:text-accent sm:flex'
              >
                <span className='grid h-5 w-5 place-items-center rounded-full bg-accent-soft text-accent'>
                  <LayoutGridIcon className='h-3 w-3' />
                </span>
                {t('nav.workspaces')}
              </Link>
              <ChevronRightIcon className='hidden h-3.5 w-3.5 shrink-0 text-border-strong sm:block' />
              <Link
                to='/workspace/personal'
                className='flex shrink-0 items-center gap-1.5 rounded-lg transition hover:text-accent'
              >
                <span className='grid h-5 w-5 place-items-center rounded-full bg-accent-soft text-[10px] font-semibold text-accent'>
                  {userInitial}
                </span>
                <span className='hidden sm:inline'>
                  {t('labels.personalWorkspace')}
                </span>
                <span className='sm:hidden'>{t('labels.workspace')}</span>
              </Link>
              <ChevronRightIcon className='h-3.5 w-3.5 shrink-0 text-border-strong' />
              <span className='flex min-w-0 items-center gap-1.5'>
                <span className='grid h-5 w-5 shrink-0 place-items-center rounded-full bg-surface-sunken text-text-muted'>
                  <KanbanIcon className='h-3 w-3' />
                </span>
                <span className='truncate'>{board.name}</span>
              </span>
            </nav>
          </div>

          <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
            <div className='flex min-w-0 flex-1 basis-52 items-center gap-2 pl-0.5'>
              {editingBoardName ? (
                <form
                  onSubmit={handleBoardNameSubmit}
                  className='flex min-w-0 flex-1 flex-wrap items-center gap-1.5'
                >
                  <div className='relative inline-grid min-w-[9rem] max-w-[min(100%,32rem)] items-center'>
                    <span
                      aria-hidden='true'
                      className='invisible col-start-1 row-start-1 overflow-hidden whitespace-pre px-2.5 text-xl font-medium tracking-[-0.02em]'
                    >
                      {boardNameDraft || t('labels.boardName')}
                    </span>
                    <input
                      value={boardNameDraft}
                      onChange={(event) => {
                        setBoardNameDraft(event.target.value)
                        if (error) {
                          setError(null)
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          event.preventDefault()
                          cancelEditingBoardName()
                        }
                      }}
                      autoFocus
                      size={1}
                      maxLength={80}
                      aria-label={t('labels.boardName')}
                      className='col-start-1 row-start-1 h-9 w-full min-w-0 rounded-[10px] border border-accent bg-surface px-2.5 text-xl font-medium tracking-[-0.02em] text-text outline-none ring-4 ring-accent/15'
                    />
                  </div>
                  <button
                    type='submit'
                    aria-label={t('boardName.save')}
                    disabled={renameBoard.isPending}
                    className='grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-accent text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#07172b]'
                  >
                    {renameBoard.isPending ? (
                      <span
                        aria-hidden='true'
                        className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent'
                      />
                    ) : (
                      <CheckIcon className='h-4 w-4' />
                    )}
                  </button>
                  <button
                    type='button'
                    aria-label={t('boardName.cancel')}
                    onClick={cancelEditingBoardName}
                    disabled={renameBoard.isPending}
                    className='grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border border-border bg-surface text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-50'
                  >
                    <XIcon className='h-4 w-4' />
                  </button>
                </form>
              ) : (
                <>
                  <h1 className='min-w-0 truncate text-xl font-medium tracking-[-0.02em] text-text'>
                    <button
                      type='button'
                      onClick={handleRenameBoard}
                      title={t('boardName.clickToRename')}
                      className='max-w-full cursor-text truncate rounded-md text-left transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
                    >
                      {board.name}
                    </button>
                  </h1>
                  <span className='shrink-0 rounded-md bg-surface-sunken px-1.5 py-0.5 text-xs font-medium text-text-muted'>
                    {totalTasks}
                  </span>
                  {board.role ? (
                    <span className='hidden shrink-0 rounded-md border border-border px-1.5 py-0.5 text-xs font-medium capitalize text-text-muted md:inline'>
                      {t(`roles.${board.role}`)}
                    </span>
                  ) : null}
                  {connectionStatus ? (
                    <span className='hidden shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-2 py-0.5 text-xs font-medium text-text-muted sm:inline-flex'>
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          connectionStatus === 'connected'
                            ? 'bg-[#22c55e]'
                            : connectionStatus === 'connecting'
                              ? 'bg-warning'
                              : 'bg-danger',
                        )}
                      />
                      {connectionStatus === 'connected'
                        ? t('labels.live')
                        : connectionStatus === 'connecting'
                          ? t('labels.connecting')
                          : t('labels.offline')}
                    </span>
                  ) : null}
                </>
              )}
            </div>

            <div className='flex shrink-0 items-center gap-2'>
              {board.members.length > 0 ? (
                <div className='hidden items-center sm:flex'>
                  <AvatarGroup members={board.members} />
                </div>
              ) : null}
              <Link
                to='/notifications'
                aria-label={t('labels.notifications')}
                className='grid h-9 w-9 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
              >
                <BellIcon className='h-4 w-4' />
              </Link>
              <ThemeToggle />
              <LanguageToggle />
              <Button
                size='sm'
                onClick={() => setShareOpen(true)}
                aria-label={t('aria.shareBoard')}
                className='h-9 px-3.5'
              >
                <ShareIcon className='h-4 w-4' />
                {t('share.button')}
              </Button>
              <Menu
                label={t('aria.accountAndBoardActions')}
                className='h-9 w-9 border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-surface-sunken'
                trigger={<MoreHorizontalIcon className='h-4 w-4' />}
                items={menuItems}
              />
            </div>
          </div>
        </div>

        {error ? (
          <div className='flex items-center justify-between gap-3 px-4 pt-3 sm:px-6 lg:ps-6 lg:pe-7'>
            <p className='flex-1 rounded-[10px] border border-danger/25 bg-danger-soft px-3.5 py-2 text-sm text-danger'>
              {error}
            </p>
            <Button
              variant='secondary'
              size='sm'
              onClick={() => setError(null)}
            >
              {t('actions.dismiss')}
            </Button>
          </div>
        ) : null}

        <BoardCanvas
          boardName={board.name}
          columns={board.columns}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onQuickAddTask={handleQuickAddTask}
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
      </div>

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

      {dialog?.type === 'delete-board' ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setDialog(null)
            }
          }}
          title={t('dialogs.deleteBoard.title')}
          description={t('dialogs.deleteBoard.description', {
            name: board.name,
          })}
          pending={deleteBoard.isPending}
          onConfirm={() => deleteBoard.mutate()}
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
          title={t('dialogs.deleteColumn.title')}
          description={t('dialogs.deleteColumn.description', {
            title: dialog.column.title,
          })}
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
          title={t('dialogs.deleteCard.title')}
          description={t('dialogs.deleteCard.description', {
            title: dialog.task.title,
          })}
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
          title={t('dialogs.removeMember.title')}
          description={t('dialogs.removeMember.description', {
            username: dialog.member.username,
          })}
          confirmLabel={t('actions.remove')}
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
          title={t('toast.title')}
          testId='board-conflict-toast'
          onDismiss={() => setToast(null)}
        >
          {toast}
        </Toast>
      ) : null}
    </div>
  )
}
