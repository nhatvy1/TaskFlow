import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { PipelineMark } from '@/components/ui/brand-mark'
import { BellIcon, MenuIcon, PanelLeftIcon } from '@/components/ui/icons'
import { Menu } from '@/components/ui/menu'
import { cn } from '@/lib/cn'
import { useAuth } from '@/providers/AuthProvider'

export function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  function handleLogout() {
    setMobileOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className='min-h-screen bg-canvas'>
      <a
        href='#app-content'
        className='sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-text'
      >
        Skip to content
      </a>

      {sidebarOpen ? (
        <aside className='fixed inset-y-3 left-3 z-30 hidden w-[260px] lg:block'>
          <AppSidebar onCollapse={() => setSidebarOpen(false)} />
        </aside>
      ) : null}

      {mobileOpen ? (
        <div className='fixed inset-0 z-40 lg:hidden'>
          <button
            type='button'
            aria-label='Close navigation menu'
            className='absolute inset-0 bg-black/30 backdrop-blur-[2px]'
            onClick={() => setMobileOpen(false)}
          />
          <aside
            id='mobile-app-sidebar'
            className='absolute bottom-3 left-3 top-3'
          >
            <AppSidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding] duration-200',
          sidebarOpen && 'lg:pl-[272px]',
        )}
      >
        <header className='sticky top-0 z-20 flex h-14 items-center gap-2 bg-canvas/90 px-4 backdrop-blur sm:px-6 lg:px-7'>
          <button
            type='button'
            aria-label='Open navigation menu'
            aria-expanded={mobileOpen}
            aria-controls='mobile-app-sidebar'
            onClick={() => setMobileOpen(true)}
            className='grid h-9 w-9 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 lg:hidden'
          >
            <MenuIcon className='h-4 w-4' />
          </button>

          {!sidebarOpen ? (
            <button
              type='button'
              aria-label='Open sidebar'
              onClick={() => setSidebarOpen(true)}
              className='hidden h-9 w-9 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 lg:grid'
            >
              <PanelLeftIcon className='h-4 w-4' />
            </button>
          ) : null}

          <Link
            to='/workspaces'
            className='flex items-center gap-2 text-text focus-visible:outline-none lg:hidden'
          >
            <PipelineMark className='h-8 w-8' />
            <span className='font-display text-lg font-semibold tracking-[-0.02em]'>
              Pipeline
            </span>
          </Link>

          <div className='ml-auto flex items-center gap-1.5'>
            <Link
              to='/notifications'
              aria-label='Notifications'
              className='grid h-9 w-9 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
            >
              <BellIcon className='h-4 w-4' />
            </Link>
            <ThemeToggle />
            <Menu
              label='Account menu'
              className='h-9 w-9 border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-surface-sunken'
              trigger={
                <span
                  aria-hidden='true'
                  className='grid h-6 w-6 place-items-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent'
                >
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
        </header>

        <main id='app-content' className='flex-1'>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
