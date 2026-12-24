import { Link } from 'react-router-dom'
import { BrandMarkScene } from '@/components/marketing/brand-mark-scene'
import { useAuth } from '@/providers/AuthProvider'

export function NotFoundPage() {
  const { user } = useAuth()

  return (
    <main className='flex min-h-screen items-center justify-center bg-canvas px-4 py-12'>
      <div className='w-full max-w-md rounded-[16px] border border-border bg-surface p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-10'>
        <div className='relative mx-auto mb-2 h-32 w-32'>
          <BrandMarkScene className='h-full w-full' />
        </div>
        <p className='mt-2 text-[13px] font-medium text-accent'>404</p>
        <h1 className='mt-1.5 text-[28px] font-medium leading-8 tracking-[-0.025em] text-text'>
          Page not found
        </h1>
        <p className='mx-auto mt-2.5 max-w-sm text-sm leading-6 text-text-muted'>
          The page you were looking for does not exist or may have moved. Head
          back home or jump into your workspace.
        </p>
        <div className='mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center'>
          <Link
            to='/'
            className='inline-flex h-9 items-center justify-center rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-medium text-text shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
          >
            Back to home
          </Link>
          {user ? (
            <Link
              to='/workspaces'
              className='inline-flex h-9 items-center justify-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:text-[#07172b]'
            >
              Open workspaces
            </Link>
          ) : (
            <Link
              to='/login'
              className='inline-flex h-9 items-center justify-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:text-[#07172b]'
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </main>
  )
}
