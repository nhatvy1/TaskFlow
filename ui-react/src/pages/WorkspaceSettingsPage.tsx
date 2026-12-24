import { Link, useParams } from 'react-router-dom'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { SearchIcon } from '@/components/ui/icons'
import {
  PERSONAL_WORKSPACE,
  isPersonalWorkspaceSlug,
} from '@/features/workspace/personal-workspace'

export function WorkspaceSettingsPage() {
  const { slug } = useParams()

  if (!isPersonalWorkspaceSlug(slug)) {
    return (
      <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
        <EmptyState
          icon={<SearchIcon className='h-5 w-5' />}
          title='Workspace not found'
          description='Choose the personal workspace to view its settings.'
          action={
            <Link
              to='/workspaces'
              className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white dark:text-canvas'
            >
              Back to workspaces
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
        Workspace settings
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        Rename the workspace, update its description or remove it.
      </p>

      <div className='mt-6 rounded-[16px] border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6'>
        <h2 className='text-sm font-semibold text-text'>Workspace details</h2>
        <dl className='mt-4 grid gap-4 text-sm sm:grid-cols-2'>
          <div>
            <dt className='text-sm font-semibold text-text-muted'>Name</dt>
            <dd className='mt-1 font-medium text-text'>
              {PERSONAL_WORKSPACE.name}
            </dd>
          </div>
          <div>
            <dt className='text-sm font-semibold text-text-muted'>Access</dt>
            <dd className='mt-1 font-medium text-text'>
              Private to you and invited board members
            </dd>
          </div>
        </dl>

        <Callout tone='info' className='mt-5' title='Editing is not available'>
          The current backend does not support renaming, changing the
          description of, or deleting workspace records. Board names can still
          be changed from each board menu.
        </Callout>

        <div className='mt-5 flex flex-wrap gap-2'>
          <Link
            to={`/workspace/${PERSONAL_WORKSPACE.slug}`}
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
          >
            Back to workspace
          </Link>
          <Link
            to={`/workspace/${PERSONAL_WORKSPACE.slug}/members`}
            className='inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken'
          >
            Manage members
          </Link>
        </div>
      </div>
    </div>
  )
}
