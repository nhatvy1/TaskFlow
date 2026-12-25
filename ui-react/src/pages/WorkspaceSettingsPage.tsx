import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { SearchIcon } from '@/components/ui/icons'
import {
  PERSONAL_WORKSPACE,
  isPersonalWorkspaceSlug,
} from '@/features/workspace/personal-workspace'

export function WorkspaceSettingsPage() {
  const { t } = useTranslation('workspace')
  const { slug } = useParams()

  if (!isPersonalWorkspaceSlug(slug)) {
    return (
      <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
        <EmptyState
          icon={<SearchIcon className='h-5 w-5' />}
          title={t('workspaceSettingsPage.notFoundTitle')}
          description={t('workspaceSettingsPage.notFoundDescription')}
          action={
            <Link
              to='/workspaces'
              className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white dark:text-canvas'
            >
              {t('actions.backToWorkspaces')}
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
      <p className='text-sm font-semibold text-text-muted'>
        {PERSONAL_WORKSPACE.name}
      </p>
      <h1 className='mt-1.5 text-[28px] font-medium leading-8 tracking-[-0.025em] text-text'>
        {t('workspaceSettingsPage.title')}
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        {t('workspaceSettingsPage.description')}
      </p>

      <div className='mt-6 rounded-[16px] border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6'>
        <h2 className='text-sm font-semibold text-text'>
          {t('workspaceSettingsPage.detailsTitle')}
        </h2>
        <dl className='mt-4 grid gap-4 text-sm sm:grid-cols-2'>
          <div>
            <dt className='text-sm font-semibold text-text-muted'>
              {t('workspaceSettingsPage.name')}
            </dt>
            <dd className='mt-1 font-medium text-text'>
              {PERSONAL_WORKSPACE.name}
            </dd>
          </div>
          <div>
            <dt className='text-sm font-semibold text-text-muted'>
              {t('workspaceSettingsPage.access')}
            </dt>
            <dd className='mt-1 font-medium text-text'>
              {t('workspaceSettingsPage.accessValue')}
            </dd>
          </div>
        </dl>

        <Callout
          tone='info'
          className='mt-5'
          title={t('workspaceSettingsPage.editingUnavailableTitle')}
        >
          {t('workspaceSettingsPage.editingUnavailableDescription')}
        </Callout>

        <div className='mt-5 flex flex-wrap gap-2'>
          <Link
            to={`/workspace/${PERSONAL_WORKSPACE.slug}`}
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
          >
            {t('actions.backToWorkspace')}
          </Link>
          <Link
            to={`/workspace/${PERSONAL_WORKSPACE.slug}/members`}
            className='inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken'
          >
            {t('actions.manageMembers')}
          </Link>
        </div>
      </div>
    </div>
  )
}
