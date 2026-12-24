import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { IconButton } from '@/components/ui/icon-button'
import { Menu } from '@/components/ui/menu'
import type { BoardSummary } from '@/lib/types'
import { relativeTime } from '@/lib/relative-time'

export function BoardCard({
  board,
  onDelete,
  starred = false,
  onToggleStar,
}: {
  board: BoardSummary
  onDelete: (board: BoardSummary) => void
  starred?: boolean
  onToggleStar?: () => void
}) {
  const navigate = useNavigate()

  return (
    <article className='group relative rounded-xl border border-border bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md'>
      <Link to={`/boards/${board.id}`} className='block pr-16'>
        <div className='flex items-start justify-between gap-3'>
          <span className='grid h-9 w-9 place-items-center rounded-lg bg-accent-soft text-sm font-black text-accent'>
            {board.name.charAt(0).toUpperCase()}
          </span>
          <Badge tone={board.role === 'owner' ? 'accent' : 'neutral'}>
            {board.role}
          </Badge>
        </div>

        <h2 className='mt-4 line-clamp-2 text-[15px] font-semibold tracking-tight text-text'>
          {board.name}
        </h2>

        <div className='mt-3 flex items-center gap-2 text-[11px] text-text-muted'>
          <span>
            {board.memberCount} {board.memberCount === 1 ? 'member' : 'members'}
          </span>
          <span className='h-1 w-1 rounded-full bg-border-strong' />
          <span>Updated {relativeTime(board.updatedAt)}</span>
        </div>
      </Link>

      <div className='absolute right-3 top-3 flex items-center gap-1'>
        {onToggleStar ? (
          <IconButton
            label={starred ? `Unstar ${board.name}` : `Star ${board.name}`}
            aria-pressed={starred}
            onClick={onToggleStar}
            className={
              starred
                ? 'border-warning/40 bg-warning/10 text-warning'
                : undefined
            }
          >
            <span aria-hidden='true'>{starred ? '★' : '☆'}</span>
          </IconButton>
        ) : null}
        <Menu
          label={`Actions for ${board.name}`}
          trigger={<span aria-hidden='true'>⋯</span>}
          items={
            board.role === 'owner'
              ? [
                  {
                    id: 'open',
                    label: 'Open board',
                    onSelect: () => {
                      navigate(`/boards/${board.id}`)
                    },
                  },
                  {
                    id: 'delete',
                    label: 'Delete board',
                    tone: 'danger',
                    onSelect: () => onDelete(board),
                  },
                ]
              : [
                  {
                    id: 'open',
                    label: 'Open board',
                    onSelect: () => {
                      navigate(`/boards/${board.id}`)
                    },
                  },
                ]
          }
        />
      </div>
    </article>
  )
}
