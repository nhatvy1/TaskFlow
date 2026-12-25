import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { LanguageToggle } from '@/components/layout/language-toggle'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { TaskFlowLogo } from '@/components/ui/brand-mark'
import { BellIcon, MenuIcon, PanelLeftIcon } from '@/components/ui/icons'
import { Menu } from '@/components/ui/menu'
import { cn } from '@/lib/cn'
import { useAuth } from '@/providers/AuthProvider'

export function AppShell() {
  const { t } = useTranslation('layout')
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
        {t('a11y.skipToContent')}
      </a>

      {sidebarOpen ? (
        <aside className='fixed inset-y-0 left-0 z-30 hidden w-[260px] lg:block'>
          <AppSidebar docked onCollapse={() => setSidebarOpen(false)} />
        </aside>
      ) : null}

      {mobileOpen ? (
        <div className='fixed inset-0 z-40 lg:hidden'>
          <button
            type='button'
            aria-label={t('appShell.closeNavigationMenu')}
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
          sidebarOpen && 'lg:pl-[260px]',
        )}
      >
        <header className='sticky top-0 z-20 flex h-14 items-center gap-2 bg-canvas/90 px-4 backdrop-blur sm:px-6 lg:px-7'>
          <button
            type='button'
            aria-label={t('appShell.openNavigationMenu')}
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
              aria-label={t('appShell.openSidebar')}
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
            <TaskFlowLogo className='h-7 w-auto text-text min-[360px]:h-9' />
          </Link>

          <div className='ml-auto flex items-center gap-1.5'>
            <Link
              to='/notifications'
              aria-label={t('nav.notifications')}
              className='grid h-9 w-9 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
            >
              <BellIcon className='h-4 w-4' />
            </Link>
            <ThemeToggle />
            <LanguageToggle />
            <Menu
              label={t('appShell.accountMenu')}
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
                  label: t('nav.workspaces'),
                  onSelect: () => navigate('/workspaces'),
                },
                {
                  id: 'profile',
                  label: t('nav.profile'),
                  onSelect: () => navigate('/settings/profile'),
                },
                {
                  id: 'account',
                  label: t('nav.account'),
                  onSelect: () => navigate('/settings/account'),
                },
                {
                  id: 'sign-out',
                  label: t('actions.signOut'),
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
