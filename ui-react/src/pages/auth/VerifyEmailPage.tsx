import { Link, useSearchParams } from 'react-router-dom'
import { Callout } from '@/components/ui/callout'
import { useAuth } from '@/providers/AuthProvider'

export function VerifyEmailPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  return (
    <div>
      <h1 className='font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-text'>
        Verify your email
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        Email verification confirms your address before you open your workspace.
      </p>

      <div className='mt-5'>
        {token ? (
          <Callout tone='warning' title='Verification is not available yet'>
            The current backend does not support email verification. Your
            account is active as soon as you register, so no action is needed.
          </Callout>
        ) : (
          <Callout tone='danger' title='Invalid verification link'>
            This verification link is missing a token or has expired. If you
            already have an account, you can sign in instead.
          </Callout>
        )}
      </div>

      <div className='mt-6 flex flex-col gap-2'>
        {user ? (
          <Link
            to='/workspaces'
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
          >
            Open workspaces
          </Link>
        ) : (
          <Link
            to='/login'
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
          >
            Go to sign in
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
