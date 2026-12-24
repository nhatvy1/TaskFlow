import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { useAuth } from '@/providers/AuthProvider'
import { cn } from '@/lib/cn'

const navLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/templates', label: 'Templates' },
]

export function MarketingLayout() {
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className='flex min-h-screen flex-col bg-canvas text-text'>
      <a
        href='#main-content'
        className='sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-text'
      >
        Skip to content
      </a>

      <header className='sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur-md'>
        <div className='mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6'>
          <Link
            to='/'
            className='flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
          >
            <span className='grid h-8 w-8 place-items-center rounded-lg bg-accent text-xs font-black text-white dark:text-canvas'>
              P
            </span>
            <span className='text-[15px] font-semibold tracking-tight'>
              Pipeline
            </span>
          </Link>

          <nav
            aria-label='Primary'
            className='ml-6 hidden items-center gap-1 md:flex'
          >
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30',
                    isActive
                      ? 'bg-surface-sunken text-text'
                      : 'text-text-muted hover:text-text',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className='ml-auto flex items-center gap-2'>
            <ThemeToggle />
            {user ? (
              <Link
                to='/workspaces'
                className='hidden rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 sm:inline-flex dark:text-canvas'
              >
                Open workspaces
              </Link>
            ) : (
              <>
                <Link
                  to='/login'
                  className='hidden rounded-lg px-3 py-2 text-sm font-medium text-text-muted transition hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 sm:inline-flex'
                >
                  Sign in
                </Link>
                <Link
                  to='/register'
                  className='hidden rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 sm:inline-flex dark:text-canvas'
                >
                  Get started
                </Link>
              </>
            )}

            <button
              type='button'
              aria-label='Toggle navigation menu'
              aria-expanded={menuOpen}
              aria-controls='mobile-marketing-menu'
              onClick={() => setMenuOpen((open) => !open)}
              className='grid h-8 w-8 place-items-center rounded-lg border border-border bg-surface text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 md:hidden'
            >
              <span aria-hidden='true' className='text-base leading-none'>
                {menuOpen ? '×' : '☰'}
              </span>
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav
            id='mobile-marketing-menu'
            aria-label='Mobile'
            onClick={() => setMenuOpen(false)}
            className='border-t border-border bg-surface px-4 py-3 md:hidden'
          >
            <div className='flex flex-col gap-1'>
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    cn(
                      'rounded-lg px-3 py-2 text-sm font-medium',
                      isActive
                        ? 'bg-surface-sunken text-text'
                        : 'text-text-muted',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              {user ? (
                <Link
                  to='/workspaces'
                  className='mt-2 rounded-lg bg-accent px-3 py-2 text-center text-sm font-semibold text-white dark:text-canvas'
                >
                  Open workspaces
                </Link>
              ) : (
                <div className='mt-2 grid grid-cols-2 gap-2'>
                  <Link
                    to='/login'
                    className='rounded-lg border border-border px-3 py-2 text-center text-sm font-semibold text-text'
                  >
                    Sign in
                  </Link>
                  <Link
                    to='/register'
                    className='rounded-lg bg-accent px-3 py-2 text-center text-sm font-semibold text-white dark:text-canvas'
                  >
                    Get started
                  </Link>
                </div>
              )}
            </div>
          </nav>
        ) : null}
      </header>

      <main id='main-content' className='flex-1'>
        <Outlet />
      </main>

      <footer className='border-t border-border bg-surface'>
        <div className='mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6'>
          <p>Pipeline — a realtime kanban board for focused teams.</p>
          <div className='flex flex-wrap items-center gap-4'>
            <Link to='/templates' className='transition hover:text-text'>
              Templates
            </Link>
            <Link to='/login' className='transition hover:text-text'>
              Sign in
            </Link>
            <a
              href='https://github.com/nhatvy1/TaskFlow'
              target='_blank'
              rel='noreferrer'
              className='transition hover:text-text'
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
