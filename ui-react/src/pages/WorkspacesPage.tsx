import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { AvatarGroup } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { PageLoader } from '@/components/ui/page-loader'
import { Skeleton } from '@/components/ui/skeleton'
import { PERSONAL_WORKSPACE } from '@/features/workspace/personal-workspace'
import { fetchWorkspaceOverview } from '@/features/workspace/queries'
import { useBoardsRealtime } from '@/hooks/useRealtime'
import { getErrorMessage } from '@/lib/errors'
import { useAuth } from '@/providers/AuthProvider'

export function WorkspacesPage() {
  const { token } = useAuth()
  useBoardsRealtime(token)

  const overviewQuery = useQuery({
    queryKey: ['workspace', PERSONAL_WORKSPACE.slug, 'overview'],
    queryFn: fetchWorkspaceOverview,
  })

  const overview = overviewQuery.data

  return (
    <div className='mx-auto w-full max-w-5xl px-4 py-8 sm:px-6'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
        <div>
          <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
            Workspaces
          </p>
          <h1 className='mt-1 text-2xl font-semibold tracking-tight text-text'>
            Your workspaces
          </h1>
          <p className='mt-1 max-w-2xl text-sm leading-6 text-text-muted'>
            Boards, teammates and shared work grouped together. This demo uses
            one personal workspace per account.
          </p>
        </div>
      </div>

      {overviewQuery.isLoading ? (
        <div className='mt-8 grid gap-4'>
          <Skeleton className='h-48 border border-border' />
          <PageLoader label='Loading workspace details' />
        </div>
      ) : overviewQuery.isError ? (
        <Callout
          tone='danger'
          className='mt-8'
          title='Could not load your workspace'
          action={
            <button
              type='button'
              onClick={() => void overviewQuery.refetch()}
              className='text-sm font-semibold underline underline-offset-2'
            >
              Try again
            </button>
          }
        >
          {getErrorMessage(overviewQuery.error, 'Please try again shortly.')}
        </Callout>
      ) : overview ? (
        <>
          <article className='mt-8 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6'>
            <div className='flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between'>
              <div className='flex min-w-0 gap-4'>
                <span className='grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-lg font-black text-accent'>
                  P
                </span>
                <div className='min-w-0'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <h2 className='text-lg font-semibold tracking-tight text-text'>
                      {PERSONAL_WORKSPACE.name}
                    </h2>
                    <Badge
                      tone={overview.role === 'owner' ? 'accent' : 'neutral'}
                    >
                      {overview.role}
                    </Badge>
                  </div>
                  <p className='mt-1 text-sm leading-6 text-text-muted'>
                    {PERSONAL_WORKSPACE.description}
                  </p>
                  <div className='mt-3 flex flex-wrap items-center gap-3 text-xs text-text-muted'>
                    <span>{overview.boards.length} boards</span>
                    <span className='h-1 w-1 rounded-full bg-border-strong' />
                    <span>{overview.members.length} members</span>
                  </div>
                </div>
              </div>

              <div className='flex shrink-0 items-center gap-3'>
                {overview.members.length > 0 ? (
                  <AvatarGroup members={overview.members} />
                ) : null}
                <Link
                  to={`/workspace/${PERSONAL_WORKSPACE.slug}`}
                  className='inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 dark:text-canvas'
                >
                  Open workspace
                </Link>
              </div>
            </div>
          </article>

          {overview.boards.length === 0 ? (
            <div className='mt-6'>
              <EmptyState
                icon='+'
                title='No boards yet'
                description='Your workspace is ready. Create your first board or start from a ready-made template.'
                action={
                  <div className='flex flex-wrap justify-center gap-2'>
                    <Link
                      to={`/workspace/${PERSONAL_WORKSPACE.slug}?new=1`}
                      className='inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
                    >
                      Create your first board
                    </Link>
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
          ) : (
            <div className='mt-6 grid gap-3 sm:grid-cols-3'>
              <div className='rounded-xl border border-border bg-surface p-4'>
                <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
                  Boards
                </p>
                <p className='mt-1 text-2xl font-semibold text-text'>
                  {overview.boards.length}
                </p>
              </div>
              <div className='rounded-xl border border-border bg-surface p-4'>
                <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
                  Shared members
                </p>
                <p className='mt-1 text-2xl font-semibold text-text'>
                  {overview.members.length}
                </p>
              </div>
              <div className='rounded-xl border border-border bg-surface p-4'>
                <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
                  Your role
                </p>
                <p className='mt-1 text-2xl font-semibold capitalize text-text'>
                  {overview.role}
                </p>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}
