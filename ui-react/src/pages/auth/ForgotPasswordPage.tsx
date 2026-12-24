import { Link } from 'react-router-dom'
import { Callout } from '@/components/ui/callout'
import { useAuth } from '@/providers/AuthProvider'

export function ForgotPasswordPage() {
  const { user } = useAuth()

  return (
    <div>
      <h1 className='font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-text'>
        Forgot your password?
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        Password reset emails help you get back into your account.
      </p>

      <div className='mt-5'>
        <Callout tone='info' title='Not available in this demo'>
          The current backend does not support password reset emails. Use the
          demo account to explore the app, or ask an administrator to reset your
          account.
        </Callout>
      </div>

      <div className='mt-6 flex flex-col gap-2'>
        <Link
          to={user ? '/workspaces' : '/login'}
          className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
        >
          {user ? 'Back to workspaces' : 'Back to sign in'}
        </Link>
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
