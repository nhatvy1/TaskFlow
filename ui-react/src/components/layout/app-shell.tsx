import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { Menu } from '@/components/ui/menu'
import { cn } from '@/lib/cn'
import { PERSONAL_WORKSPACE_SLUG } from '@/features/workspace/personal-workspace'
import { useAuth } from '@/providers/AuthProvider'

const primaryNav = [
  { to: '/workspaces', label: 'Workspaces', end: true, icon: '◫' },
  {
    to: `/workspace/${PERSONAL_WORKSPACE_SLUG}`,
    label: 'Boards',
    end: true,
    icon: '▦',
  },
  { to: '/templates', label: 'Templates', end: false, icon: '◈' },
  { to: '/notifications', label: 'Notifications', end: false, icon: '◔' },
]

const accountNav = [
  { to: '/settings/profile', label: 'Profile', icon: '◉' },
  { to: '/settings/account', label: 'Account', icon: '⚙' },
]

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30',
    isActive
      ? 'bg-accent-soft text-accent'
      : 'text-text-muted hover:bg-surface-sunken hover:text-text',
  )
}

export function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  function handleLogout() {
    setMobileOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const sidebar = (
    <div
      className='flex h-full flex-col gap-6 p-4'
      onClick={() => setMobileOpen(false)}
    >
      <Link
        to='/workspaces'
        className='flex items-center gap-2.5 rounded-lg px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
      >
        <span className='grid h-8 w-8 place-items-center rounded-lg bg-accent text-xs font-black text-white dark:text-canvas'>
          P
        </span>
        <span className='text-[15px] font-semibold tracking-tight'>
          Pipeline
        </span>
      </Link>

      <nav aria-label='App navigation' className='flex flex-1 flex-col gap-1'>
        <p className='px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
          Workspace
        </p>
        {primaryNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={navClass}
          >
            <span aria-hidden='true' className='w-4 text-center'>
              {item.icon}
            </span>
            {item.label}
          </NavLink>
        ))}

        <p className='mt-5 px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
          You
        </p>
        {accountNav.map((item) => (
          <NavLink key={item.to} to={item.to} className={navClass}>
            <span aria-hidden='true' className='w-4 text-center'>
              {item.icon}
            </span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className='rounded-xl border border-border bg-surface-sunken/60 p-3'>
        <p className='truncate text-sm font-semibold text-text'>
          {user?.fullName ?? 'Signed in'}
        </p>
        <p className='truncate text-xs text-text-muted'>
          @{user?.username ?? ''}
        </p>
        <button
          type='button'
          onClick={handleLogout}
          className='mt-2 text-xs font-semibold text-text-muted underline-offset-2 transition hover:text-danger hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
        >
          Sign out
        </button>
      </div>
    </div>
  )

  return (
    <div className='min-h-screen bg-canvas'>
      <a
        href='#app-content'
        className='sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-text'
      >
        Skip to content
      </a>

      <aside className='fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface lg:block'>
        {sidebar}
      </aside>

      {mobileOpen ? (
        <div className='fixed inset-0 z-40 lg:hidden'>
          <button
            type='button'
            aria-label='Close navigation menu'
            className='absolute inset-0 bg-black/40'
            onClick={() => setMobileOpen(false)}
          />
          <aside
            id='mobile-app-sidebar'
            className='absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-border bg-surface shadow-xl'
          >
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className='flex min-h-screen flex-col lg:pl-64'>
        <header className='sticky top-0 z-20 border-b border-border bg-surface/80 backdrop-blur-md'>
          <div className='flex h-14 items-center gap-3 px-4 sm:px-6'>
            <button
              type='button'
              aria-label='Open navigation menu'
              aria-expanded={mobileOpen}
              aria-controls='mobile-app-sidebar'
              onClick={() => setMobileOpen(true)}
              className='grid h-8 w-8 place-items-center rounded-lg border border-border bg-surface text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 lg:hidden'
            >
              <span aria-hidden='true'>☰</span>
            </button>

            <Link
              to='/workspaces'
              className='text-sm font-semibold tracking-tight text-text lg:hidden'
            >
              Pipeline
            </Link>

            <div className='ml-auto flex items-center gap-2'>
              <Link
                to='/notifications'
                aria-label='Notifications'
                className='grid h-8 w-8 place-items-center rounded-lg border border-border bg-surface text-text-muted transition hover:border-border-strong hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
              >
                <span aria-hidden='true'>◔</span>
              </Link>
              <ThemeToggle />
              <Menu
                label='Account menu'
                trigger={
                  <span aria-hidden='true' className='text-xs font-bold'>
                    {(user?.fullName ?? user?.username ?? 'U')
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                }
                items={[
                  {
                    id: 'workspaces',
                    label: 'Workspaces',
                    onSelect: () => navigate('/workspaces'),
                  },
                  {
                    id: 'profile',
                    label: 'Profile',
                    onSelect: () => navigate('/settings/profile'),
                  },
                  {
                    id: 'account',
                    label: 'Account',
                    onSelect: () => navigate('/settings/account'),
                  },
                  {
                    id: 'sign-out',
                    label: 'Sign out',
                    tone: 'danger',
                    onSelect: handleLogout,
                  },
                ]}
              />
            </div>
          </div>
        </header>

        <main id='app-content' className='flex-1'>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
