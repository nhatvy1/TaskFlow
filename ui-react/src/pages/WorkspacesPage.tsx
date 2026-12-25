import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AvatarGroup } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { TaskFlowMark } from '@/components/ui/brand-mark'
import { PageLoader } from '@/components/ui/page-loader'
import { Skeleton } from '@/components/ui/skeleton'
import { PERSONAL_WORKSPACE } from '@/features/workspace/personal-workspace'
import { fetchWorkspaceOverview } from '@/features/workspace/queries'
import { useBoardsRealtime } from '@/hooks/useRealtime'
import { getErrorMessage } from '@/lib/errors'
import { useAuth } from '@/providers/AuthProvider'
import { PlusIcon } from '@/components/ui/icons'

export function WorkspacesPage() {
  const { t } = useTranslation('workspace')
  const { token } = useAuth()
  useBoardsRealtime(token)

  const overviewQuery = useQuery({
    queryKey: ['workspace', PERSONAL_WORKSPACE.slug, 'overview'],
    queryFn: fetchWorkspaceOverview,
  })

  const overview = overviewQuery.data

  return (
    <div className='mx-auto w-full max-w-6xl px-4 pb-10 pt-5 sm:px-6 lg:px-7'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
        <div>
          <span className='inline-flex items-center gap-2 text-[13px] font-medium text-text-muted'>
            <span className='h-1.5 w-1.5 rounded-full bg-accent' />
            {t('workspacesPage.eyebrow')}
          </span>
          <h1 className='mt-1.5 text-[28px] font-medium leading-8 tracking-[-0.025em] text-text sm:text-[32px] sm:leading-10'>
            {t('workspacesPage.title')}
          </h1>
          <p className='mt-2 max-w-2xl text-sm leading-6 text-text-muted'>
            {t('workspacesPage.description')}
          </p>
        </div>
      </div>

      {overviewQuery.isLoading ? (
        <div className='mt-7 grid gap-4'>
          <Skeleton className='h-44 rounded-[16px] border border-border' />
          <PageLoader label={t('workspacesPage.loadingDetails')} />
        </div>
      ) : overviewQuery.isError ? (
        <Callout
          tone='danger'
          className='mt-7'
          title={t('workspacesPage.loadError')}
          action={
            <button
              type='button'
              onClick={() => void overviewQuery.refetch()}
              className='text-sm font-medium underline underline-offset-2'
            >
              {t('actions.tryAgain')}
            </button>
          }
        >
          {getErrorMessage(
            overviewQuery.error,
            t('errors.pleaseTryAgainShortly'),
          )}
        </Callout>
      ) : overview ? (
        <>
          <article className='mt-7 rounded-[16px] border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6'>
            <div className='flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between'>
              <div className='flex min-w-0 items-center gap-4'>
                <span className='grid h-14 w-14 shrink-0 place-items-center rounded-[12px] bg-accent-soft'>
                  <TaskFlowMark className='h-10 w-10' />
                </span>
                <div className='min-w-0'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <h2 className='text-xl font-medium tracking-[-0.015em] text-text'>
                      {PERSONAL_WORKSPACE.name}
                    </h2>
                    <Badge
                      tone={overview.role === 'owner' ? 'accent' : 'neutral'}
                    >
                      {t(`roles.${overview.role}`)}
                    </Badge>
                  </div>
                  <p className='mt-1 max-w-xl text-sm leading-6 text-text-muted'>
                    {PERSONAL_WORKSPACE.description}
                  </p>
                  <div className='mt-2 flex flex-wrap items-center gap-3 text-[13px] font-medium text-text-muted'>
                    <span>
                      {t('counts.boards', { count: overview.boards.length })}
                    </span>
                    <span className='h-1 w-1 rounded-full bg-border-strong' />
                    <span>
                      {t('counts.members', { count: overview.members.length })}
                    </span>
                  </div>
                </div>
              </div>

              <div className='flex shrink-0 flex-wrap items-center gap-2.5'>
                {overview.members.length > 0 ? (
                  <AvatarGroup members={overview.members} />
                ) : null}
                <Link
                  to={`/workspace/${PERSONAL_WORKSPACE.slug}`}
                  className='inline-flex h-9 items-center justify-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:text-[#07172b]'
                >
                  {t('actions.openWorkspace')}
                </Link>
              </div>
            </div>
          </article>

          {overview.boards.length === 0 ? (
            <div className='mt-5'>
              <EmptyState
                icon={<PlusIcon className='h-5 w-5' />}
                title={t('workspacesPage.noBoardsTitle')}
                description={t('workspacesPage.noBoardsDescription')}
                action={
                  <div className='flex flex-wrap justify-center gap-2'>
                    <Link
                      to={`/workspace/${PERSONAL_WORKSPACE.slug}?new=1`}
                      className='inline-flex h-9 items-center justify-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white transition hover:bg-accent-hover dark:text-[#07172b]'
                    >
                      {t('workspacesPage.createFirstBoard')}
                    </Link>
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
          ) : (
            <div className='mt-5 grid gap-3 sm:grid-cols-3'>
              <div className='rounded-[16px] border border-border bg-surface-sunken p-4'>
                <p className='text-[13px] font-medium text-text-muted'>
                  {t('workspacesPage.stats.boards')}
                </p>
                <p className='mt-1 text-[28px] font-medium leading-8 text-text'>
                  {overview.boards.length}
                </p>
              </div>
              <div className='rounded-[16px] border border-border bg-surface-sunken p-4'>
                <p className='text-[13px] font-medium text-text-muted'>
                  {t('workspacesPage.stats.sharedMembers')}
                </p>
                <p className='mt-1 text-[28px] font-medium leading-8 text-text'>
                  {overview.members.length}
                </p>
              </div>
              <div className='rounded-[16px] border border-border bg-surface-sunken p-4'>
                <p className='text-[13px] font-medium text-text-muted'>
                  {t('workspacesPage.stats.yourRole')}
                </p>
                <p className='mt-1 text-[28px] font-medium capitalize leading-8 text-text'>
                  {t(`roles.${overview.role}`)}
                </p>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}
