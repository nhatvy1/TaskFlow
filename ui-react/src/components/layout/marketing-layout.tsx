import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { LanguageToggle } from '@/components/layout/language-toggle'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { TaskFlowLogo } from '@/components/ui/brand-mark'
import { MenuIcon, XIcon } from '@/components/ui/icons'
import { useAuth } from '@/providers/AuthProvider'
import { useTiltDelegation } from '@/hooks/useTiltDelegation'
import { cn } from '@/lib/cn'

const navLinks = [
  { to: '/', labelKey: 'nav.home', end: true },
  { to: '/templates', labelKey: 'nav.templates' },
]

export function MarketingLayout() {
  const { t } = useTranslation('layout')
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  useTiltDelegation()

  return (
    <div className='flex min-h-screen flex-col bg-canvas text-text'>
      <a
        href='#main-content'
        className='sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-text'
      >
        {t('a11y.skipToContent')}
      </a>

      <header className='sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md'>
        <div className='mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6'>
          <Link
            to='/'
            className='flex items-center gap-2.5 rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
          >
            <TaskFlowLogo className='h-9 w-auto text-text' />
          </Link>

          <nav
            aria-label={t('marketingLayout.primaryNav')}
            className='ml-5 hidden items-center gap-1 md:flex'
          >
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-[10px] px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                    isActive
                      ? 'bg-surface-sunken text-text'
                      : 'text-text-muted hover:bg-surface-sunken hover:text-text',
                  )
                }
              >
                {t(link.labelKey)}
              </NavLink>
            ))}
          </nav>

          <div className='ml-auto flex items-center gap-1.5'>
            <ThemeToggle />
            <LanguageToggle />
            {user ? (
              <Link
                to='/workspaces'
                className='hidden h-9 items-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:inline-flex dark:text-[#07172b]'
              >
                {t('actions.openWorkspaces')}
              </Link>
            ) : (
              <>
                <Link
                  to='/login'
                  className='hidden h-9 items-center rounded-[10px] px-3 text-[13px] font-medium text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:inline-flex'
                >
                  {t('actions.signIn')}
                </Link>
                <Link
                  to='/register'
                  className='hidden h-9 items-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:inline-flex dark:text-[#07172b]'
                >
                  {t('marketingLayout.getStarted')}
                </Link>
              </>
            )}

            <button
              type='button'
              aria-label={t('marketingLayout.toggleNavigationMenu')}
              aria-expanded={menuOpen}
              aria-controls='mobile-marketing-menu'
              onClick={() => setMenuOpen((open) => !open)}
              className='grid h-9 w-9 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 md:hidden'
            >
              {menuOpen ? (
                <XIcon className='h-4 w-4' />
              ) : (
                <MenuIcon className='h-4 w-4' />
              )}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav
            id='mobile-marketing-menu'
            aria-label={t('marketingLayout.mobileNav')}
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
                      'rounded-[10px] px-3 py-2 text-sm font-medium',
                      isActive
                        ? 'bg-surface-sunken text-text'
                        : 'text-text-muted',
                    )
                  }
                >
                  {t(link.labelKey)}
                </NavLink>
              ))}
              {user ? (
                <Link
                  to='/workspaces'
                  className='mt-2 rounded-[10px] bg-accent px-3 py-2 text-center text-sm font-medium text-white dark:text-[#07172b]'
                >
                  {t('actions.openWorkspaces')}
                </Link>
              ) : (
                <div className='mt-2 grid grid-cols-2 gap-2'>
                  <Link
                    to='/login'
                    className='rounded-[10px] border border-border px-3 py-2 text-center text-sm font-medium text-text'
                  >
                    {t('actions.signIn')}
                  </Link>
                  <Link
                    to='/register'
                    className='rounded-[10px] bg-accent px-3 py-2 text-center text-sm font-medium text-white dark:text-[#07172b]'
                  >
                    {t('marketingLayout.getStarted')}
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

      <footer className='border-t border-border bg-surface-sunken'>
        <div className='mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between'>
          <div className='flex items-center gap-3 text-text'>
            <TaskFlowLogo className='h-8 w-auto shrink-0' />
            <div>
              <p className='text-sm font-medium'>
                {t('marketingLayout.footer.heading')}
              </p>
              <p className='text-[13px] text-text-muted'>
                {t('marketingLayout.footer.description')}
              </p>
            </div>
          </div>
          <div className='flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-text-muted'>
            <Link to='/templates' className='transition hover:text-text'>
              {t('nav.templates')}
            </Link>
            <Link to='/login' className='transition hover:text-text'>
              {t('actions.signIn')}
            </Link>
            <a
              href='https://github.com/nhatvy1/TaskFlow'
              target='_blank'
              rel='noreferrer'
              className='transition hover:text-text'
            >
              {t('marketingLayout.footer.github')}
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
