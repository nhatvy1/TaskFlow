import type { ConnectionStatus } from '@/hooks/useRealtime'
import type { BoardMember, BoardRole } from '@/lib/types'
import { AvatarGroup } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Menu, type MenuItem } from '@/components/ui/menu'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { Link } from 'react-router-dom'

function LivePill({ status }: { status: ConnectionStatus }) {
  const label =
    status === 'connected'
      ? 'Live'
      : status === 'connecting'
        ? 'Connecting'
        : 'Offline'

  const color =
    status === 'connected'
      ? 'bg-success'
      : status === 'connecting'
        ? 'bg-warning'
        : 'bg-danger'

  return (
    <span className='hidden items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] text-text-muted sm:inline-flex'>
      <span className={`h-1.5 w-1.5 rounded-full ${color}`} />
      {label}
    </span>
  )
}

export function AppHeader({
  title,
  workspace,
  role,
  members,
  connectionStatus,
  onShare,
  menuItems,
}: {
  title: string
  workspace?: string
  role?: BoardRole
  members?: BoardMember[]
  connectionStatus?: ConnectionStatus
  onShare?: () => void
  menuItems: MenuItem[]
}) {
  return (
    <header className='sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur-md'>
      <div className='flex h-14 items-center gap-2.5 px-4 sm:px-6'>
        <Link
          to='/workspaces'
          aria-label='Back to workspaces'
          className='grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent text-[11px] font-black text-white dark:text-canvas'
        >
          P
        </Link>

        {workspace ? (
          <Link
            to='/workspace/personal'
            className='hidden text-sm font-medium text-text-muted transition hover:text-text sm:block'
          >
            {workspace}
          </Link>
        ) : (
          <span className='text-sm font-semibold tracking-tight'>Pipeline</span>
        )}

        <span className='hidden h-4 w-px bg-border sm:block' />
        <h1 className='min-w-0 truncate text-[15px] font-semibold tracking-tight'>
          {title}
        </h1>
        {role ? (
          <Badge tone={role === 'owner' ? 'accent' : 'neutral'}>{role}</Badge>
        ) : null}

        <div className='ml-auto flex items-center gap-2'>
          {connectionStatus ? <LivePill status={connectionStatus} /> : null}
          {members?.length ? <AvatarGroup members={members} /> : null}
          {onShare ? (
            <Button size='sm' onClick={onShare}>
              Share
            </Button>
          ) : null}
          <ThemeToggle />
          <Menu
            label='Account and board actions'
            trigger={<span aria-hidden='true'>⋯</span>}
            items={menuItems}
          />
        </div>
      </div>
    </header>
  )
}
