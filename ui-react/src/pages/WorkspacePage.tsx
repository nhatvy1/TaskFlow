import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BoardCard } from '@/components/boards/board-card'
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
import { SearchIcon, PlusIcon } from '@/components/ui/icons'

type SortOption = 'updated-desc' | 'name-asc' | 'starred-first'

export function WorkspacePage() {
  const { t } = useTranslation('workspace')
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
      setError(getErrorMessage(err, t('workspacePage.createError')))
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
      setError(getErrorMessage(err, t('workspacePage.deleteError')))
    },
  })

  if (!validSlug) {
    return (
      <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
        <EmptyState
          icon={<SearchIcon className='h-5 w-5' />}
          title={t('workspacePage.notFoundTitle')}
          description={t('workspacePage.notFoundDescription')}
          action={
            <Link
              to='/workspaces'
              className='inline-flex h-9 items-center justify-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white transition hover:bg-accent-hover dark:text-[#07172b]'
            >
              {t('actions.backToWorkspaces')}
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
      setFieldError(t('validation.boardNameRequired'))
      return
    }

    if (name.length > 80) {
      setFieldError(t('validation.boardNameMax', { max: 80 }))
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
    <div className='mx-auto w-full max-w-6xl px-4 pb-10 pt-5 sm:px-6 lg:px-7'>
      <div className='flex flex-col justify-between gap-5 lg:flex-row lg:items-end'>
        <div>
          <span className='inline-flex items-center gap-2 text-[13px] font-medium text-text-muted'>
            <span className='h-1.5 w-1.5 rounded-full bg-accent' />
            {t('labels.workspace')}
          </span>
          <h1 className='mt-1.5 text-[28px] font-medium leading-8 tracking-[-0.025em] text-text sm:text-[32px] sm:leading-10'>
            {PERSONAL_WORKSPACE.name}
          </h1>
          <p className='mt-2 max-w-2xl text-sm leading-6 text-text-muted'>
            {PERSONAL_WORKSPACE.description}
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <Link
            to={`/workspace/${PERSONAL_WORKSPACE.slug}/members`}
            className='inline-flex h-9 items-center justify-center rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-medium text-text shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
          >
            {t('labels.members')}
          </Link>
          <Link
            to={`/workspace/${PERSONAL_WORKSPACE.slug}/settings`}
            className='inline-flex h-9 items-center justify-center rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-medium text-text shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
          >
            {t('nav.settings')}
          </Link>
          <Button
            onClick={() => {
              setCreating(true)
              setError(null)
            }}
          >
            {t('workspacePage.newBoard')}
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
                className='text-lg font-medium tracking-[-0.015em] text-text'
              >
                {t('nav.boards')}
              </h2>
              <p className='mt-0.5 text-sm text-text-muted'>
                {t('workspacePage.boardsDescription')}
              </p>
            </div>
            <div className='flex flex-col gap-2 sm:flex-row'>
              <label className='block'>
                <span className='sr-only'>
                  {t('workspacePage.searchBoards')}
                </span>
                <input
                  type='search'
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t('workspacePage.searchBoards')}
                  className='h-9 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-text outline-none transition placeholder:text-text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/15 sm:w-48'
                />
              </label>
              <label className='block'>
                <span className='sr-only'>{t('workspacePage.sortBoards')}</span>
                <select
                  value={sort}
                  onChange={(event) =>
                    setSort(event.target.value as SortOption)
                  }
                  className='h-9 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-text outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15 sm:w-44'
                >
                  <option value='updated-desc'>
                    {t('workspacePage.sort.updatedDesc')}
                  </option>
                  <option value='name-asc'>
                    {t('workspacePage.sort.nameAsc')}
                  </option>
                  <option value='starred-first'>
                    {t('workspacePage.sort.starredFirst')}
                  </option>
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
              title={t('workspacePage.boardsLoadError')}
              action={
                <button
                  type='button'
                  onClick={() => void boardsQuery.refetch()}
                  className='text-sm font-semibold underline underline-offset-2'
                >
                  {t('actions.tryAgain')}
                </button>
              }
            >
              {getErrorMessage(
                boardsQuery.error,
                t('errors.pleaseTryAgainShortly'),
              )}
            </Callout>
          ) : boards.length === 0 ? (
            <div className='mt-4'>
              <EmptyState
                icon={<PlusIcon className='h-5 w-5' />}
                title={t('workspacePage.createFirstBoardTitle')}
                description={t('workspacePage.createFirstBoardDescription')}
                action={
                  <div className='flex flex-wrap justify-center gap-2'>
                    <Button
                      onClick={() => {
                        setCreating(true)
                        setError(null)
                      }}
                    >
                      {t('workspacePage.newBoard')}
                    </Button>
                    <Link
                      to='/templates'
                      className='inline-flex h-9 items-center justify-center rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-medium text-text transition hover:bg-surface-sunken'
                    >
                      {t('actions.browseTemplates')}
                    </Link>
                  </div>
                }
              />
            </div>
          ) : filtered.length === 0 ? (
            <div className='mt-4'>
              <EmptyState
                icon={<SearchIcon className='h-5 w-5' />}
                title={t('workspacePage.noMatchesTitle')}
                description={t('workspacePage.noMatchesDescription', {
                  query: search.trim(),
                })}
                action={
                  <Button variant='secondary' onClick={() => setSearch('')}>
                    {t('actions.clearSearch')}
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
          className='h-fit rounded-[16px] border border-border bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
        >
          <div className='flex items-center justify-between gap-2'>
            <h2
              id='recent-heading'
              className='text-base font-medium tracking-[-0.01em] text-text'
            >
              {t('workspacePage.recentActivity')}
            </h2>
            <span className='grid h-5 min-w-5 place-items-center rounded-md bg-surface-sunken px-1.5 text-xs font-medium text-text-muted'>
              {recent.length}
            </span>
          </div>
          <p className='mt-1 text-[13px] leading-5 text-text-muted'>
            {t('workspacePage.recentDescription')}
          </p>

          {recent.length === 0 ? (
            <p className='mt-4 text-sm text-text-muted'>
              {t('workspacePage.noRecentActivity')}
            </p>
          ) : (
            <ul className='mt-3 space-y-3'>
              {recent.map((board) => (
                <li key={board.id} className='flex items-start gap-2.5'>
                  <span className='mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-[8px] bg-accent-soft text-xs font-medium text-accent'>
                    {board.name.charAt(0).toUpperCase()}
                  </span>
                  <div className='min-w-0'>
                    <Link
                      to={`/boards/${board.id}`}
                      className='block truncate text-[13px] font-medium text-text hover:text-accent'
                    >
                      {board.name}
                    </Link>
                    <p className='text-xs text-text-muted'>
                      {t('labels.updated', {
                        time: relativeTime(board.updatedAt),
                      })}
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
        eyebrow={t('labels.board')}
        title={t('workspacePage.dialogTitle')}
        footer={
          <>
            <Button
              variant='secondary'
              onClick={() => {
                setCreating(false)
                setSearchParams({}, { replace: true })
              }}
            >
              {t('actions.cancel')}
            </Button>
            <Button
              type='submit'
              form='create-board-form'
              loading={createBoard.isPending}
            >
              {t('workspacePage.createBoard')}
            </Button>
          </>
        }
      >
        <form id='create-board-form' onSubmit={handleCreateSubmit}>
          <Input
            label={t('labels.boardName')}
            value={newBoardName}
            onChange={(event) => setNewBoardName(event.target.value)}
            maxLength={80}
            autoFocus
            placeholder={t('workspacePage.productLaunchPlaceholder')}
            error={fieldError}
            hint={t('workspacePage.boardNameHint')}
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
        title={t('workspacePage.deleteTitle')}
        description={
          boardToDelete
            ? t('workspacePage.deleteDescription', {
                name: boardToDelete.name,
              })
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
