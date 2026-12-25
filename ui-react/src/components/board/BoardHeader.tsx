import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { ConnectionStatus } from '@/hooks/useRealtime'
import type { BoardDetail } from '@/lib/types'
import { cn } from '@/lib/cn'
import { AvatarGroup } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { LanguageToggle } from '@/components/layout/language-toggle'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { Menu } from '@/components/ui/menu'
import {
  BellIcon,
  CheckIcon,
  ChevronRightIcon,
  ImageIcon,
  MenuIcon,
  MoreHorizontalIcon,
  PanelLeftIcon,
  PencilIcon,
  ShareIcon,
  TrashIcon,
  XIcon,
} from '@/components/ui/icons'

interface BoardHeaderProps {
  board: BoardDetail
  totalTasks: number
  connectionStatus: ConnectionStatus
  canManage: boolean
  hasCustomBackground: boolean
  sidebarOpen: boolean
  mobileOpen: boolean
  onOpenMobileSidebar: () => void
  onOpenSidebar: () => void
  editingBoardName: boolean
  boardNameDraft: string
  onBoardNameDraftChange: (value: string) => void
  onStartEditingBoardName: () => void
  onCancelEditingBoardName: () => void
  onSubmitBoardName: (event: FormEvent<HTMLFormElement>) => void
  renamePending: boolean
  onRenameBoard: () => void
  onDeleteBoard: () => void
  onOpenShare: () => void
  onOpenBackground: () => void
}

const liveLabelKeys: Record<ConnectionStatus, string> = {
  connected: 'labels.live',
  connecting: 'labels.connecting',
  disconnected: 'labels.offline',
}

const liveDotColors: Record<ConnectionStatus, string> = {
  connected: 'bg-[#22c55e]',
  connecting: 'bg-warning',
  disconnected: 'bg-danger',
}

export function BoardHeader({
  board,
  totalTasks,
  connectionStatus,
  canManage,
  hasCustomBackground,
  sidebarOpen,
  mobileOpen,
  onOpenMobileSidebar,
  onOpenSidebar,
  editingBoardName,
  boardNameDraft,
  onBoardNameDraftChange,
  onStartEditingBoardName,
  onCancelEditingBoardName,
  onSubmitBoardName,
  renamePending,
  onRenameBoard,
  onDeleteBoard,
  onOpenShare,
  onOpenBackground,
}: BoardHeaderProps) {
  const { t } = useTranslation('board')
  const menuItems = canManage
    ? [
        {
          id: 'rename',
          label: t('menu.renameBoard'),
          icon: <PencilIcon className='h-3.5 w-3.5' />,
          onSelect: onRenameBoard,
        },
        {
          id: 'delete',
          label: t('menu.deleteBoard'),
          tone: 'danger' as const,
          icon: <TrashIcon className='h-3.5 w-3.5' />,
          onSelect: onDeleteBoard,
        },
      ]
    : []

  return (
    <header
      className={cn(
        'shrink-0 border-b px-4 py-3 sm:px-6 lg:px-7',
        hasCustomBackground
          ? 'border-black/10 bg-surface/60 backdrop-blur-xl dark:border-white/10 dark:bg-surface/55'
          : 'border-border bg-canvas',
      )}
    >
      <div className='flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3'>
        <div className='flex min-w-0 items-center gap-2.5 sm:flex-1 sm:gap-3'>
          <button
            type='button'
            aria-label={t('aria.openNavigationMenu')}
            aria-expanded={mobileOpen}
            aria-controls='mobile-board-sidebar'
            onClick={onOpenMobileSidebar}
            className='grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 lg:hidden'
          >
            <MenuIcon className='h-4 w-4' />
          </button>

          {!sidebarOpen ? (
            <button
              type='button'
              aria-label={t('aria.openSidebar')}
              onClick={onOpenSidebar}
              className='hidden h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 lg:grid'
            >
              <PanelLeftIcon className='h-4 w-4' />
            </button>
          ) : null}

          <div className='min-w-0 flex-1'>
            <nav
              aria-label={t('aria.breadcrumb')}
              className='flex min-w-0 items-center gap-1 text-[11px] font-medium text-text-muted'
            >
              <Link
                to='/workspaces'
                className='hidden shrink-0 rounded transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:inline'
              >
                {t('nav.workspaces')}
              </Link>
              <ChevronRightIcon className='hidden h-3 w-3 shrink-0 text-border-strong sm:block' />
              <Link
                to='/workspace/personal'
                className='truncate rounded transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
              >
                {t('labels.personalWorkspace')}
              </Link>
            </nav>

            <div className='mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
              {editingBoardName ? (
                <form
                  onSubmit={onSubmitBoardName}
                  className='flex min-w-0 flex-wrap items-center gap-1.5'
                >
                  <div className='relative inline-grid min-w-[9rem] max-w-[min(100%,30rem)] items-center'>
                    <span
                      aria-hidden='true'
                      className='invisible col-start-1 row-start-1 overflow-hidden whitespace-pre px-2.5 text-[19px] font-semibold tracking-[-0.02em]'
                    >
                      {boardNameDraft || t('labels.boardName')}
                    </span>
                    <input
                      value={boardNameDraft}
                      onChange={(event) =>
                        onBoardNameDraftChange(event.target.value)
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          event.preventDefault()
                          onCancelEditingBoardName()
                        }
                      }}
                      autoFocus
                      size={1}
                      maxLength={80}
                      aria-label={t('labels.boardName')}
                      className='col-start-1 row-start-1 h-9 w-full min-w-0 rounded-[10px] border border-accent bg-surface px-2.5 text-[19px] font-semibold tracking-[-0.02em] text-text outline-none ring-4 ring-accent/15'
                    />
                  </div>
                  <button
                    type='submit'
                    aria-label={t('boardName.save')}
                    disabled={renamePending}
                    className='grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-accent text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#07172b]'
                  >
                    {renamePending ? (
                      <span
                        aria-hidden='true'
                        className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent'
                      />
                    ) : (
                      <CheckIcon className='h-4 w-4' />
                    )}
                  </button>
                  <button
                    type='button'
                    aria-label={t('boardName.cancel')}
                    onClick={onCancelEditingBoardName}
                    disabled={renamePending}
                    className='grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border border-border bg-surface text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-50'
                  >
                    <XIcon className='h-4 w-4' />
                  </button>
                </form>
              ) : (
                <>
                  <h1 className='min-w-0 truncate text-[19px] font-semibold leading-7 tracking-[-0.02em] text-text'>
                    {canManage ? (
                      <button
                        type='button'
                        onClick={onStartEditingBoardName}
                        title={t('boardName.clickToRename')}
                        className='max-w-full cursor-text truncate rounded-md text-left transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
                      >
                        {board.name}
                      </button>
                    ) : (
                      board.name
                    )}
                  </h1>
                  <span className='inline-flex h-5 shrink-0 items-center rounded-md bg-surface-sunken px-1.5 text-[11px] font-medium tabular-nums text-text-muted'>
                    {t('counts.cards', { count: totalTasks })}
                  </span>
                  <span className='hidden h-5 shrink-0 items-center rounded-md border border-border px-1.5 text-[11px] font-medium capitalize text-text-muted md:inline-flex'>
                    {t(`roles.${board.role}`)}
                  </span>
                  <span className='hidden h-5 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-2 text-[11px] font-medium text-text-muted sm:inline-flex'>
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        liveDotColors[connectionStatus],
                      )}
                    />
                    {t(liveLabelKeys[connectionStatus])}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className='flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2'>
          {board.members.length > 0 ? (
            <div className='hidden items-center md:flex'>
              <AvatarGroup members={board.members} />
            </div>
          ) : null}

          <span
            aria-hidden='true'
            className='mx-0.5 hidden h-5 w-px bg-border sm:block'
          />

          <Button
            variant='secondary'
            size='sm'
            onClick={onOpenBackground}
            aria-label={t('aria.changeBoardBackground')}
            className={cn(
              'h-9 px-3',
              hasCustomBackground &&
                'border-accent/35 bg-accent-soft text-accent hover:bg-accent-soft',
            )}
          >
            <ImageIcon className='h-4 w-4' />
            <span className='hidden min-[360px]:inline'>
              {t('background.change')}
            </span>
          </Button>

          <Link
            to='/notifications'
            aria-label={t('labels.notifications')}
            className='hidden h-9 w-9 place-items-center rounded-[10px] border border-border bg-surface text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:grid'
          >
            <BellIcon className='h-4 w-4' />
          </Link>
          <ThemeToggle />
          <LanguageToggle />
          <Button
            size='sm'
            onClick={onOpenShare}
            aria-label={t('aria.shareBoard')}
            className='h-9 px-3 sm:px-3.5'
          >
            <ShareIcon className='h-4 w-4' />
            <span className='hidden min-[360px]:inline'>
              {t('share.button')}
            </span>
          </Button>
          {canManage ? (
            <Menu
              label={t('aria.boardActions')}
              className='h-9 w-9 border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-surface-sunken'
              trigger={<MoreHorizontalIcon className='h-4 w-4' />}
              items={menuItems}
            />
          ) : null}
        </div>
      </div>
    </header>
  )
}
