import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { IconButton } from '@/components/ui/icon-button'
import {
  ClockIcon,
  KanbanIcon,
  MoreHorizontalIcon,
  StarIcon,
  UsersIcon,
} from '@/components/ui/icons'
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
  const { t } = useTranslation('workspace')
  const navigate = useNavigate()

  return (
    <article className='group relative rounded-[16px] border border-border bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition duration-200 hover:border-border-strong hover:shadow-[0_10px_24px_-14px_rgba(0,0,0,0.24)]'>
      <Link to={`/boards/${board.id}`} className='block pr-16'>
        <div className='flex items-center gap-3'>
          <span className='grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-accent-soft text-accent'>
            <KanbanIcon className='h-[18px] w-[18px]' />
          </span>
          <div className='min-w-0'>
            <h2 className='truncate text-[15px] font-medium tracking-[-0.01em] text-text group-hover:text-accent'>
              {board.name}
            </h2>
            <p className='mt-0.5 text-[13px] text-text-muted'>
              {board.role === 'owner'
                ? t('boardCard.youOwn')
                : t('boardCard.sharedWithYou')}
            </p>
          </div>
        </div>

        <div className='mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border pt-3 text-xs font-medium text-text-muted'>
          <span className='inline-flex items-center gap-1.5'>
            <UsersIcon className='h-3.5 w-3.5' />
            {t('counts.members', { count: board.memberCount })}
          </span>
          <span className='h-1 w-1 rounded-full bg-border-strong' />
          <span className='inline-flex items-center gap-1.5'>
            <ClockIcon className='h-3.5 w-3.5' />
            {t('labels.updated', { time: relativeTime(board.updatedAt) })}
          </span>
        </div>
      </Link>

      <div className='absolute right-3 top-3 flex items-center gap-0.5'>
        {onToggleStar ? (
          <IconButton
            label={
              starred
                ? t('boardCard.unstar', { name: board.name })
                : t('boardCard.star', { name: board.name })
            }
            aria-pressed={starred}
            onClick={onToggleStar}
            className={
              starred
                ? 'text-accent hover:bg-accent-soft hover:text-accent'
                : undefined
            }
          >
            <StarIcon
              className='h-4 w-4'
              fill={starred ? 'currentColor' : 'none'}
            />
          </IconButton>
        ) : null}
        <Menu
          label={t('boardCard.actionsFor', { name: board.name })}
          trigger={<MoreHorizontalIcon className='h-4 w-4' />}
          items={
            board.role === 'owner'
              ? [
                  {
                    id: 'open',
                    label: t('boardCard.openBoard'),
                    onSelect: () => {
                      navigate(`/boards/${board.id}`)
                    },
                  },
                  {
                    id: 'delete',
                    label: t('boardCard.deleteBoard'),
                    tone: 'danger',
                    onSelect: () => onDelete(board),
                  },
                ]
              : [
                  {
                    id: 'open',
                    label: t('boardCard.openBoard'),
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
