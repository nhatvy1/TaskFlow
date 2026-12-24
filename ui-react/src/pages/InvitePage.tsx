import { Link } from 'react-router-dom'
import { Callout } from '@/components/ui/callout'
import { useAuth } from '@/providers/AuthProvider'

export function InvitePage() {
  const { user } = useAuth()

  return (
    <div>
      <h1 className='font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-text'>
        Workspace invitation
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        Invitation links let you join a workspace in one click.
      </p>

      <div className='mt-5'>
        <Callout tone='warning' title='Invitation links are not available'>
          The current backend adds teammates directly by username from the
          Members page instead of sending invite tokens. This link cannot be
          accepted or declined.
        </Callout>
      </div>

      <div className='mt-6 flex flex-col gap-2'>
        {user ? (
          <Link
            to='/workspace/personal/members'
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
          >
            Manage board members
          </Link>
        ) : (
          <Link
            to='/login'
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
          >
            Sign in
          </Link>
        )}
        <Link
          to='/'
          className='inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken'
        >
          Back to home
        </Link>
      </div>
    </div>
  )
}
