import { Link, useSearchParams } from 'react-router-dom'
import { Callout } from '@/components/ui/callout'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  return (
    <div>
      <h1 className='font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-text'>
        Choose a new password
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        Reset links can only be used once and expire after a short time.
      </p>

      <div className='mt-5'>
        {token ? (
          <Callout tone='warning' title='Password reset is not available yet'>
            The current backend does not support password reset tokens. Your
            password cannot be changed from this page.
          </Callout>
        ) : (
          <Callout tone='danger' title='Invalid reset link'>
            This reset link is missing a token or has expired. Request a new
            link from the forgot password page when password reset becomes
            available.
          </Callout>
        )}
      </div>

      <div className='mt-6 flex flex-col gap-2'>
        <Link
          to='/login'
          className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
        >
          Back to sign in
        </Link>
        <Link
          to='/forgot-password'
          className='inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken'
        >
          Forgot password
        </Link>
      </div>
    </div>
  )
}
