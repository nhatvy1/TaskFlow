import { useSortable } from '@dnd-kit/react/sortable'
import type { BoardTask } from '@/lib/types'
import { cn } from '@/lib/cn'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Menu } from '@/components/ui/menu'
import { relativeTime } from '@/lib/relative-time'

export function TaskCard({
  task,
  index,
  onEdit,
  onDelete,
}: {
  task: BoardTask
  index: number
  onEdit: (task: BoardTask) => void
  onDelete: (task: BoardTask) => void
}) {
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
        'group relative cursor-pointer rounded-lg border border-border bg-surface p-2.5 shadow-sm transition hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30',
        isDragging && 'rotate-1 scale-[1.02] opacity-60 shadow-xl',
      )}
    >
      <p className='pr-4 text-[13px] font-semibold leading-5 text-text'>
        {task.title}
      </p>

      {task.description ? (
        <p className='mt-1 line-clamp-2 text-[11px] leading-4 text-text-muted'>
          {task.description}
        </p>
      ) : null}

      <div className='mt-2 flex items-center justify-between gap-2'>
        <span className='text-[10px] text-text-muted'>
          {relativeTime(task.updatedAt)}
        </span>

        <div className='flex items-center gap-1'>
          <button
            ref={isCoarsePointer ? handleRef : undefined}
            type='button'
            aria-label={`Drag ${task.title}`}
            onClick={(event) => event.stopPropagation()}
            className={cn(
              'grid h-6 w-6 cursor-grab place-items-center rounded text-text-muted transition hover:bg-surface-sunken hover:text-text active:cursor-grabbing',
              isCoarsePointer
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100',
            )}
          >
            <span aria-hidden='true'>≡</span>
          </button>
          <div onClick={(event) => event.stopPropagation()}>
            <Menu
              className={cn(
                'h-6 w-6 border-transparent bg-transparent',
                isCoarsePointer
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100',
              )}
              label={`${task.title} actions`}
              trigger={<span aria-hidden='true'>⋯</span>}
              items={[
                {
                  id: 'edit',
                  label: 'Edit card',
                  onSelect: () => onEdit(task),
                },
                {
                  id: 'delete',
                  label: 'Delete card',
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
