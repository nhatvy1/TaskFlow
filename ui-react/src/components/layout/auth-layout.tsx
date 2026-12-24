import { Link, Outlet } from 'react-router-dom'
import { ThemeToggle } from '@/components/theme/theme-toggle'

export function AuthLayout() {
  return (
    <div className='relative flex min-h-screen items-center justify-center bg-canvas px-4 py-12'>
      <div className='absolute right-4 top-4'>
        <ThemeToggle />
      </div>
      <div className='w-full max-w-[400px]'>
        <Link
          to='/'
          className='mx-auto mb-5 flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
        >
          <span className='grid h-8 w-8 place-items-center rounded-lg bg-accent text-xs font-black text-white dark:text-canvas'>
            P
          </span>
          <span className='text-[15px] font-semibold tracking-tight'>
            Pipeline
          </span>
        </Link>
        <div className='rounded-2xl border border-border bg-surface p-7 shadow-[0_20px_50px_rgba(20,20,18,0.08)]'>
          <Outlet />
        </div>
      </div>
    </div>
  )
}
