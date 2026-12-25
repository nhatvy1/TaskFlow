import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { fetchBoards } from '@/features/workspace/queries'
import { PERSONAL_WORKSPACE_SLUG } from '@/features/workspace/personal-workspace'
import { useAuth } from '@/providers/AuthProvider'
import { TaskFlowMark } from '@/components/ui/brand-mark'
import {
  BellIcon,
  HomeIcon,
  KanbanIcon,
  LayoutGridIcon,
  PanelLeftIcon,
  SettingsIcon,
  SparklesIcon,
  UserIcon,
} from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import { QuickSearch } from './quick-search'

interface AppSidebarProps {
  onNavigate?: () => void
  onCollapse?: () => void
  docked?: boolean
}

export function AppSidebar({
  onNavigate,
  onCollapse,
  docked = false,
}: AppSidebarProps) {
  const { t } = useTranslation('layout')
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const pathname = location.pathname

  const boardsQuery = useQuery({
    queryKey: ['boards'],
    queryFn: fetchBoards,
    retry: false,
  })
  const boardCount = boardsQuery.data?.length ?? 0

  const workspacePath = `/workspace/${PERSONAL_WORKSPACE_SLUG}`
  const isBoardsActive =
    pathname === workspacePath ||
    pathname.startsWith(`${workspacePath}/`) ||
    pathname.startsWith('/boards')

  const tabs = [
    {
      to: '/',
      label: t('nav.home'),
      icon: HomeIcon,
      active: pathname === '/',
    },
    {
      to: `/workspace/${PERSONAL_WORKSPACE_SLUG}`,
      label: t('nav.boards'),
      icon: KanbanIcon,
      active: isBoardsActive,
    },
    {
      to: '/templates',
      label: t('nav.templates'),
      icon: SparklesIcon,
      active: pathname.startsWith('/templates'),
    },
  ]

  const primaryNav = [
    {
      to: '/workspaces',
      label: t('nav.workspaces'),
      icon: LayoutGridIcon,
      active: pathname.startsWith('/workspaces'),
    },
    {
      to: `/workspace/${PERSONAL_WORKSPACE_SLUG}`,
      label: t('nav.boards'),
      icon: KanbanIcon,
      active: isBoardsActive,
      badge: boardCount > 0 ? boardCount : undefined,
    },
    {
      to: '/templates',
      label: t('nav.templates'),
      icon: SparklesIcon,
      active: pathname.startsWith('/templates'),
    },
    {
      to: '/notifications',
      label: t('nav.notifications'),
      icon: BellIcon,
      active: pathname.startsWith('/notifications'),
    },
  ]

  const accountNav = [
    {
      to: '/settings/profile',
      label: t('nav.profile'),
      icon: UserIcon,
      active: pathname.startsWith('/settings/profile'),
    },
    {
      to: '/settings/account',
      label: t('nav.account'),
      icon: SettingsIcon,
      active: pathname.startsWith('/settings/account'),
    },
  ]

  function handleSignOut() {
    onNavigate?.()
    logout()
    navigate('/login', { replace: true })
  }

  const navItemClass = (active: boolean) =>
    cn(
      'flex h-9 items-center gap-2 rounded-[10px] px-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
      active
        ? 'bg-accent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_1px_2px_rgba(0,131,255,0.25)] hover:bg-accent'
        : 'text-text hover:bg-[#ebebeb] dark:hover:bg-[#232327]',
    )

  return (
    <aside
      className={cn(
        'sidebar-panel flex h-full flex-col overflow-hidden p-[5px]',
        docked ? 'sidebar-docked w-full' : 'w-[260px] rounded-[24px] border',
      )}
    >
      <div className='flex min-h-0 flex-1 flex-col'>
        <div className='sidebar-control relative flex w-full rounded-[18px] p-0.5'>
          {tabs.map((tab) => {
            const TabIcon = tab.icon

            return (
              <Link
                key={tab.to}
                to={tab.to}
                onClick={onNavigate}
                aria-current={tab.active ? 'page' : undefined}
                className={cn(
                  'flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-2xl px-2 text-[13px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                  tab.active
                    ? 'sidebar-active-tab flex-[1.55] text-text shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'flex-1 text-text-muted hover:text-text',
                )}
              >
                <TabIcon className='h-4 w-4 shrink-0' />
                {tab.active ? (
                  <span className='truncate'>{tab.label}</span>
                ) : null}
              </Link>
            )
          })}
        </div>

        <div className='mt-3 flex items-center justify-between gap-2 px-1.5'>
          <Link
            to='/settings/profile'
            onClick={onNavigate}
            className='flex min-w-0 items-center gap-2 rounded-lg py-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
          >
            <span className='grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#d9d9d9] text-[11px] font-semibold text-[#4a4a4a] dark:bg-[#2c2c31] dark:text-[#c9c9cf]'>
              {(user?.fullName ?? user?.username ?? 'U')
                .charAt(0)
                .toUpperCase()}
            </span>
            <span className='truncate text-sm font-medium text-text'>
              {user?.fullName ?? t('appSidebar.signedIn')}
            </span>
          </Link>
          {onCollapse ? (
            <button
              type='button'
              onClick={onCollapse}
              aria-label={t('appSidebar.collapseSidebar')}
              className='sidebar-hover grid h-7 w-7 shrink-0 place-items-center rounded-lg text-text-muted transition hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
            >
              <PanelLeftIcon className='h-4 w-4' />
            </button>
          ) : null}
        </div>

        <div className='px-1.5'>
          <QuickSearch />
        </div>

        <nav
          aria-label={t('appSidebar.navigationLabel')}
          className='board-scroll mt-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-1.5'
        >
          {primaryNav.map((item) => {
            const NavIcon = item.icon

            return (
              <Link
                key={item.to + item.label}
                to={item.to}
                onClick={onNavigate}
                aria-current={item.active ? 'page' : undefined}
                className={navItemClass(item.active)}
              >
                <NavIcon className='h-[18px] w-[18px] shrink-0' />
                <span className='truncate'>{item.label}</span>
                {item.badge ? (
                  <span
                    className={cn(
                      'ms-auto text-xs font-medium',
                      item.active ? 'text-white/80' : 'text-text-muted',
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}

          <div className='my-2 h-px bg-[#ebebeb] dark:bg-[#232327]' />

          {accountNav.map((item) => {
            const NavIcon = item.icon

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                aria-current={item.active ? 'page' : undefined}
                className={navItemClass(item.active)}
              >
                <NavIcon className='h-[18px] w-[18px] shrink-0' />
                <span className='truncate'>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      <div className='mt-3 px-1.5 pb-1'>
        <div className='rounded-[16px] border border-border bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:bg-[#1a1a1d]'>
          <div className='flex items-center gap-2.5'>
            <TaskFlowMark className='h-8 w-8 shrink-0' />
            <div className='min-w-0'>
              <p className='truncate text-[13px] font-medium text-text'>
                {user?.fullName ?? 'TaskFlow'}
              </p>
              <p className='truncate text-xs text-text-muted'>
                @{user?.username ?? ''}
              </p>
            </div>
          </div>
          <button
            type='button'
            onClick={handleSignOut}
            className='mt-3 flex h-8 w-full items-center justify-center rounded-lg border border-border bg-surface text-xs font-medium text-text transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
          >
            {t('actions.signOut')}
          </button>
        </div>
        <p className='mt-2 px-1 text-[11px] text-text-muted'>
          {t('appSidebar.tagline')}
        </p>
      </div>
    </aside>
  )
}
