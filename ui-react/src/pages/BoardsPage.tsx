import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppHeader } from '@/components/layout/app-header'
import { BoardCard } from '@/components/boards/board-card'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { getErrorMessage } from '@/lib/errors'
import type { BoardSummary } from '@/lib/types'
import { useBoardsRealtime } from '@/hooks/useRealtime'
import { useAuth } from '@/providers/AuthProvider'

export function BoardsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, token, isReady, logout } = useAuth()
  const [creating, setCreating] = useState(false)
  const [newBoardName, setNewBoardName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [boardToDelete, setBoardToDelete] = useState<BoardSummary | null>(null)
  const connectionStatus = useBoardsRealtime(token)

  useEffect(() => {
    if (isReady && !user) {
      navigate('/', { replace: true })
    }
  }, [isReady, navigate, user])

  const boardsQuery = useQuery({
    queryKey: ['boards'],
    queryFn: async () => {
      const { data } = await api.get<BoardSummary[]>('/boards')
      return data
    },
    enabled: Boolean(user),
  })

  const createBoard = useMutation({
    mutationFn: async (name: string) => {
      const { data } = await api.post<BoardSummary>('/boards', { name })
      return data
    },
    onSuccess: (board) => {
      setNewBoardName('')
      setCreating(false)
      setError(null)
      queryClient.setQueryData<BoardSummary[]>(['boards'], (current) =>
        current ? [board, ...current] : [board],
      )
      void queryClient.invalidateQueries({ queryKey: ['boards'] })
    },
    onError: (err) => {
      setError(getErrorMessage(err, 'Could not create the board.'))
    },
  })

  const deleteBoard = useMutation({
    mutationFn: async (boardId: number) => {
      await api.delete(`/boards/${boardId}`)
      return boardId
    },
    onSuccess: (boardId) => {
      setBoardToDelete(null)
      queryClient.setQueryData<BoardSummary[]>(['boards'], (current) =>
        current?.filter((board) => board.id !== boardId),
      )
      void queryClient.invalidateQueries({ queryKey: ['boards'] })
    },
    onError: (err) => {
      setError(getErrorMessage(err, 'Could not delete the board.'))
    },
  })

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = newBoardName.trim()

    if (!name) {
      setError('Give your board a name first.')
      return
    }

    setError(null)
    createBoard.mutate(name)
  }

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  function handleDelete(board: BoardSummary) {
    setBoardToDelete(board)
  }

  if (!isReady || !user) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-canvas'>
        <span className='h-6 w-6 animate-spin rounded-full border-2 border-border border-t-accent' />
      </main>
    )
  }

  const boards = boardsQuery.data ?? []

  return (
    <main className='min-h-screen bg-canvas'>
      <AppHeader
        title='Boards'
        connectionStatus={connectionStatus}
        menuItems={[
          { id: 'sign-out', label: 'Sign out', onSelect: handleLogout },
        ]}
      />

      <div className='mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6'>
        <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
          <div>
            <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
              Workspace
            </p>
            <h1 className='mt-1 text-2xl font-semibold tracking-tight text-text'>
              Boards
            </h1>
            <p className='mt-1 text-sm text-text-muted'>
              Private boards for your projects. Invite teammates to collaborate
              in realtime.
            </p>
          </div>

          <Button
            onClick={() => {
              setCreating((value) => !value)
              setError(null)
            }}
          >
            {creating ? 'Cancel' : 'New board'}
          </Button>
        </div>

        {creating ? (
          <form
            onSubmit={handleCreate}
            className='mt-5 flex flex-col gap-2 rounded-xl border border-border bg-surface p-3 sm:flex-row'
          >
            <input
              value={newBoardName}
              onChange={(event) => setNewBoardName(event.target.value)}
              maxLength={80}
              autoFocus
              placeholder='Product launch'
              className='h-10 w-full flex-1 rounded-lg border border-border bg-surface px-3 text-sm outline-none transition placeholder:text-text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20'
            />
            <Button type='submit' loading={createBoard.isPending}>
              Create board
            </Button>
          </form>
        ) : null}

        {error ? (
          <p className='mt-4 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger'>
            {error}
          </p>
        ) : null}

        {boardsQuery.isLoading ? (
          <div className='mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className='h-40 border border-border' />
            ))}
          </div>
        ) : boardsQuery.isError ? (
          <div className='mt-8 rounded-xl border border-danger/30 bg-danger-soft p-5 text-sm text-danger'>
            {getErrorMessage(boardsQuery.error, 'Could not load your boards.')}
          </div>
        ) : boards.length === 0 ? (
          <div className='mt-8 rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center'>
            <div className='mx-auto grid h-11 w-11 place-items-center rounded-xl bg-accent-soft text-lg font-bold text-accent'>
              +
            </div>
            <h2 className='mt-4 text-base font-semibold text-text'>
              No boards yet
            </h2>
            <p className='mx-auto mt-1 max-w-sm text-sm text-text-muted'>
              Create your first board and start organizing work into columns and
              cards.
            </p>
            <Button className='mt-4' onClick={() => setCreating(true)}>
              Create a board
            </Button>
          </div>
        ) : (
          <div className='mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            {boards.map((board) => (
              <BoardCard key={board.id} board={board} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(boardToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setBoardToDelete(null)
          }
        }}
        title='Delete board?'
        description={
          boardToDelete
            ? `Delete "${boardToDelete.name}" and all of its cards? This cannot be undone.`
            : ''
        }
        pending={deleteBoard.isPending}
        onConfirm={() => {
          if (boardToDelete) {
            deleteBoard.mutate(boardToDelete.id)
          }
        }}
      />
    </main>
  )
}
