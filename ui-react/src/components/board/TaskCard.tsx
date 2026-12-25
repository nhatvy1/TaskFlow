import { useSortable } from '@dnd-kit/react/sortable'
import { useTranslation } from 'react-i18next'
import type { BoardTask } from '@/lib/types'
import { cn } from '@/lib/cn'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import {
  ChevronRightIcon,
  GripVerticalIcon,
  MoreHorizontalIcon,
  TagIcon,
} from '@/components/ui/icons'
import { Menu } from '@/components/ui/menu'
import { relativeTime } from '@/lib/relative-time'

export function TaskCard({
  boardName,
  columnTitle,
  task,
  index,
  onEdit,
  onDelete,
}: {
  boardName: string
  columnTitle: string
  task: BoardTask
  index: number
  onEdit: (task: BoardTask) => void
  onDelete: (task: BoardTask) => void
}) {
  const { t } = useTranslation('board')
  const isCoarsePointer = useMediaQuery('(pointer: coarse)')
  const { ref, handleRef, isDragging } = useSortable({
    id: `task-${task.id}`,
    index,
    type: 'task',
    accept: 'task',
    group: `column-${task.columnId}`,
  })

  return (
    <article
      ref={ref}
      data-testid={`task-${task.id}`}
      role='button'
      tabIndex={0}
      onClick={() => onEdit(task)}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onEdit(task)
        }
      }}
      className={cn(
        'group relative w-full cursor-pointer rounded-[12px] bg-surface-elevated p-3 text-left shadow-[0_1px_1px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.04] transition duration-150 hover:shadow-[0_4px_12px_-4px_rgba(0,0,0,0.16)] hover:ring-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 dark:ring-white/[0.06]',
        isDragging &&
          'rotate-1 scale-[1.02] opacity-70 shadow-[0_16px_30px_-12px_rgba(0,0,0,0.3)] ring-accent',
      )}
    >
      <div className='flex flex-col gap-2'>
        <div className='flex items-center justify-between gap-2'>
          <div className='flex min-w-0 items-center gap-1 text-[13px] font-medium leading-[18px] text-text-muted'>
            <span className='shrink-0'>TF-{task.id}</span>
            <ChevronRightIcon className='h-3 w-3 shrink-0 text-border-strong' />
            <span className='truncate'>{boardName}</span>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-1.5'>
          <span className='inline-flex h-[22px] items-center gap-1 rounded-md bg-accent-soft px-1.5 text-[13px] font-medium leading-[18px] text-[#0066cc] dark:text-[#7cc0ff]'>
            <TagIcon className='h-3 w-3' />
            {columnTitle}
          </span>
        </div>

        <p className='text-sm font-medium leading-5 text-text'>{task.title}</p>

        {task.description ? (
          <p className='line-clamp-2 text-[13px] leading-[18px] text-text-muted'>
            {task.description}
          </p>
        ) : null}

        <div className='flex min-h-6 items-center justify-between gap-2'>
          <span className='text-[13px] font-medium leading-[18px] text-text-muted'>
            {t('labels.updated', { time: relativeTime(task.updatedAt) })}
          </span>

          <div
            onClick={(event) => event.stopPropagation()}
            className={cn(
              'flex items-center gap-0.5',
              isCoarsePointer
                ? 'opacity-100'
                : 'opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100',
            )}
          >
            <button
              ref={isCoarsePointer ? handleRef : undefined}
              type='button'
              aria-label={t('aria.dragTask', { title: task.title })}
              onClick={(event) => event.stopPropagation()}
              className='grid h-6 w-6 cursor-grab place-items-center rounded-md text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 active:cursor-grabbing'
            >
              <GripVerticalIcon className='h-3.5 w-3.5' />
            </button>
            <Menu
              className='h-6 w-6'
              label={t('aria.taskActions', { title: task.title })}
              trigger={<MoreHorizontalIcon className='h-4 w-4' />}
              items={[
                {
                  id: 'edit',
                  label: t('menu.editCard'),
                  onSelect: () => onEdit(task),
                },
                {
                  id: 'delete',
                  label: t('menu.deleteCard'),
                  tone: 'danger',
                  onSelect: () => onDelete(task),
                },
              ]}
            />
          </div>
        </div>
      </div>
    </article>
  )
}
