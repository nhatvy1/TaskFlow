import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BoardCard } from '@/components/boards/board-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  PERSONAL_WORKSPACE,
  isPersonalWorkspaceSlug,
} from '@/features/workspace/personal-workspace'
import { fetchBoards } from '@/features/workspace/queries'
import { useStarredBoards } from '@/features/workspace/use-starred-boards'
import { useBoardsRealtime } from '@/hooks/useRealtime'
import { api } from '@/lib/api'
import { getErrorMessage } from '@/lib/errors'
import { relativeTime } from '@/lib/relative-time'
import type { BoardSummary } from '@/lib/types'
import { useAuth } from '@/providers/AuthProvider'

type SortOption = 'updated-desc' | 'name-asc' | 'starred-first'

export function WorkspacePage() {
  const { slug } = useParams()
  const { token } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortOption>('updated-desc')
  const [creating, setCreating] = useState(searchParams.get('new') === '1')
  const [newBoardName, setNewBoardName] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [boardToDelete, setBoardToDelete] = useState<BoardSummary | null>(null)
  const { isStarred, toggleStar } = useStarredBoards()
  useBoardsRealtime(token)

  const validSlug = isPersonalWorkspaceSlug(slug)

  const boardsQuery = useQuery({
    queryKey: ['boards'],
    queryFn: fetchBoards,
    enabled: validSlug,
  })

  const createBoard = useMutation({
    mutationFn: async (name: string) => {
      const { data } = await api.post<BoardSummary>('/boards', { name })
      return data
    },
    onSuccess: (board) => {
      setNewBoardName('')
      setCreating(false)
      setFieldError(null)
      setError(null)
      setSearchParams({}, { replace: true })
      void queryClient.invalidateQueries({ queryKey: ['boards'] })
      void queryClient.invalidateQueries({ queryKey: ['workspace'] })
      navigate(`/boards/${board.id}`)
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
    onSuccess: () => {
      setBoardToDelete(null)
      setError(null)
      void queryClient.invalidateQueries({ queryKey: ['boards'] })
      void queryClient.invalidateQueries({ queryKey: ['workspace'] })
    },
    onError: (err) => {
      setError(getErrorMessage(err, 'Could not delete the board.'))
    },
  })

  if (!validSlug) {
    return (
      <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
        <EmptyState
          icon='?'
          title='Workspace not found'
          description='This demo only includes the personal workspace. Choose it from your workspace list to continue.'
          action={
            <Link
              to='/workspaces'
              className='inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
            >
              Back to workspaces
            </Link>
          }
        />
      </div>
    )
  }

  function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = newBoardName.trim()

    if (!name) {
      setFieldError('Give your board a name first.')
      return
    }

    if (name.length > 80) {
      setFieldError('Board name must be at most 80 characters.')
      return
    }

    setFieldError(null)
    setError(null)
    createBoard.mutate(name)
  }

  const boards = boardsQuery.data ?? []
  const filtered = boards
    .filter((board) =>
      board.name.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => {
      if (sort === 'name-asc') {
        return a.name.localeCompare(b.name)
      }

      if (sort === 'starred-first') {
        const diff = Number(isStarred(b.id)) - Number(isStarred(a.id))
        if (diff !== 0) {
          return diff
        }
      }

      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })

  const recent = [...boards]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
    .slice(0, 5)

  return (
    <div className='mx-auto w-full max-w-6xl px-4 py-8 sm:px-6'>
      <div className='flex flex-col justify-between gap-4 lg:flex-row lg:items-end'>
        <div>
          <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
            Workspace
          </p>
          <h1 className='mt-1 text-2xl font-semibold tracking-tight text-text'>
            {PERSONAL_WORKSPACE.name}
          </h1>
          <p className='mt-1 max-w-2xl text-sm leading-6 text-text-muted'>
            {PERSONAL_WORKSPACE.description}
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <Link
            to={`/workspace/${PERSONAL_WORKSPACE.slug}/members`}
            className='inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
          >
            Members
          </Link>
          <Link
            to={`/workspace/${PERSONAL_WORKSPACE.slug}/settings`}
            className='inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
          >
            Settings
          </Link>
          <Button
            onClick={() => {
              setCreating(true)
              setError(null)
            }}
          >
            New board
          </Button>
        </div>
      </div>

      {error ? (
        <Callout tone='danger' className='mt-5'>
          {error}
        </Callout>
      ) : null}

      <div className='mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]'>
        <section aria-labelledby='boards-heading'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
            <div>
              <h2
                id='boards-heading'
                className='text-sm font-semibold text-text'
              >
                Boards
              </h2>
              <p className='text-xs text-text-muted'>
                Search, star and sort your boards.
              </p>
            </div>
            <div className='flex flex-col gap-2 sm:flex-row'>
              <label className='block'>
                <span className='sr-only'>Search boards</span>
                <input
                  type='search'
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder='Search boards'
                  className='h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none transition placeholder:text-text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20 sm:w-48'
                />
              </label>
              <label className='block'>
                <span className='sr-only'>Sort boards</span>
                <select
                  value={sort}
                  onChange={(event) =>
                    setSort(event.target.value as SortOption)
                  }
                  className='h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 sm:w-44'
                >
                  <option value='updated-desc'>Recently updated</option>
                  <option value='name-asc'>Name A–Z</option>
                  <option value='starred-first'>Starred first</option>
                </select>
              </label>
            </div>
          </div>

          {boardsQuery.isLoading ? (
            <div className='mt-4 grid gap-3 sm:grid-cols-2'>
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className='h-40 border border-border' />
              ))}
            </div>
          ) : boardsQuery.isError ? (
            <Callout
              tone='danger'
              className='mt-4'
              title='Could not load your boards'
              action={
                <button
                  type='button'
                  onClick={() => void boardsQuery.refetch()}
                  className='text-sm font-semibold underline underline-offset-2'
                >
                  Try again
                </button>
              }
            >
              {getErrorMessage(boardsQuery.error, 'Please try again shortly.')}
            </Callout>
          ) : boards.length === 0 ? (
            <div className='mt-4'>
              <EmptyState
                icon='+'
                title='Create your first board'
                description='Start with a blank board or pick a template with columns and cards ready to go.'
                action={
                  <div className='flex flex-wrap justify-center gap-2'>
                    <Button
                      onClick={() => {
                        setCreating(true)
                        setError(null)
                      }}
                    >
                      New board
                    </Button>
                    <Link
                      to='/templates'
                      className='inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken'
                    >
                      Browse templates
                    </Link>
                  </div>
                }
              />
            </div>
          ) : filtered.length === 0 ? (
            <div className='mt-4'>
              <EmptyState
                icon='⌕'
                title='No matching boards'
                description={`No board matches “${search.trim()}”. Try a different search.`}
                action={
                  <Button variant='secondary' onClick={() => setSearch('')}>
                    Clear search
                  </Button>
                }
              />
            </div>
          ) : (
            <div className='mt-4 grid gap-3 sm:grid-cols-2'>
              {filtered.map((board) => (
                <BoardCard
                  key={board.id}
                  board={board}
                  starred={isStarred(board.id)}
                  onToggleStar={() => toggleStar(board.id)}
                  onDelete={setBoardToDelete}
                />
              ))}
            </div>
          )}
        </section>

        <aside
          aria-labelledby='recent-heading'
          className='h-fit rounded-2xl border border-border bg-surface p-4'
        >
          <div className='flex items-center justify-between gap-2'>
            <h2 id='recent-heading' className='text-sm font-semibold text-text'>
              Recent activity
            </h2>
            <Badge tone='neutral'>{recent.length}</Badge>
          </div>
          <p className='mt-1 text-xs leading-5 text-text-muted'>
            Boards that were updated most recently.
          </p>

          {recent.length === 0 ? (
            <p className='mt-4 text-sm text-text-muted'>No recent activity.</p>
          ) : (
            <ul className='mt-3 space-y-3'>
              {recent.map((board) => (
                <li key={board.id} className='flex items-start gap-2.5'>
                  <span className='mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent-soft text-[11px] font-black text-accent'>
                    {board.name.charAt(0).toUpperCase()}
                  </span>
                  <div className='min-w-0'>
                    <Link
                      to={`/boards/${board.id}`}
                      className='block truncate text-sm font-medium text-text hover:text-accent'
                    >
                      {board.name}
                    </Link>
                    <p className='text-[11px] text-text-muted'>
                      Updated {relativeTime(board.updatedAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      <Dialog
        open={creating}
        onOpenChange={(open) => {
          setCreating(open)
          if (!open) {
            setFieldError(null)
            setSearchParams({}, { replace: true })
          }
        }}
        eyebrow='Board'
        title='Create a board'
        footer={
          <>
            <Button
              variant='secondary'
              onClick={() => {
                setCreating(false)
                setSearchParams({}, { replace: true })
              }}
            >
              Cancel
            </Button>
            <Button
              type='submit'
              form='create-board-form'
              loading={createBoard.isPending}
            >
              Create board
            </Button>
          </>
        }
      >
        <form id='create-board-form' onSubmit={handleCreateSubmit}>
          <Input
            label='Board name'
            value={newBoardName}
            onChange={(event) => setNewBoardName(event.target.value)}
            maxLength={80}
            autoFocus
            placeholder='Product launch'
            error={fieldError}
            hint='You can rename or delete it later from the board menu.'
          />
        </form>
      </Dialog>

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
    </div>
  )
}
