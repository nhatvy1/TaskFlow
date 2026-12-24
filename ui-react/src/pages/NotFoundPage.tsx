import { Link } from 'react-router-dom'
import { useAuth } from '@/providers/AuthProvider'

export function NotFoundPage() {
  const { user } = useAuth()

  return (
    <main className='flex min-h-screen items-center justify-center bg-canvas px-4 py-12'>
      <div className='w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-sm'>
        <span className='mx-auto grid h-10 w-10 place-items-center rounded-xl bg-accent text-sm font-black text-white dark:text-canvas'>
          P
        </span>
        <p className='mt-5 text-xs font-bold uppercase tracking-[0.2em] text-accent'>
          404
        </p>
        <h1 className='mt-2 text-2xl font-semibold tracking-tight text-text'>
          Page not found
        </h1>
        <p className='mt-2 text-sm leading-6 text-text-muted'>
          The page you were looking for does not exist or may have moved. Head
          back home or jump into your workspace.
        </p>
        <div className='mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center'>
          <Link
            to='/'
            className='inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
          >
            Back to home
          </Link>
          {user ? (
            <Link
              to='/workspaces'
              className='inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 dark:text-canvas'
            >
              Open workspaces
            </Link>
          ) : (
            <Link
              to='/login'
              className='inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 dark:text-canvas'
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </main>
  )
}
