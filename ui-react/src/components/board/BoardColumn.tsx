import { useSortable } from '@dnd-kit/react/sortable'
import type { BoardColumn as BoardColumnType, BoardTask } from '@/lib/types'
import { cn } from '@/lib/cn'
import { Menu, type MenuItem } from '@/components/ui/menu'
import { TaskCard } from './TaskCard'

export function BoardColumn({
  column,
  index,
  columnCount,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onRenameColumn,
  onDeleteColumn,
  onMoveColumn,
}: {
  column: BoardColumnType
  index: number
  columnCount: number
  onAddTask: (columnId: number) => void
  onEditTask: (task: BoardTask) => void
  onDeleteTask: (task: BoardTask) => void
  onRenameColumn: (column: BoardColumnType) => void
  onDeleteColumn: (column: BoardColumnType) => void
  onMoveColumn: (column: BoardColumnType, direction: -1 | 1) => void
}) {
  const { ref, handleRef, isDragging, isDropTarget } = useSortable({
    id: `column-${column.id}`,
    index,
    type: 'column',
    accept: ['task', 'column'],
    collisionPriority: 1,
    transition: { duration: 180 },
  })

  const items: MenuItem[] = [
    {
      id: 'rename',
      label: 'Rename column',
      onSelect: () => onRenameColumn(column),
    },
    ...(index > 0
      ? [
          {
            id: 'move-left',
            label: 'Move left',
            onSelect: () => onMoveColumn(column, -1),
          },
        ]
      : []),
    ...(index < columnCount - 1
      ? [
          {
            id: 'move-right',
            label: 'Move right',
            onSelect: () => onMoveColumn(column, 1),
          },
        ]
      : []),
    {
      id: 'delete',
      label: 'Delete column',
      tone: 'danger',
      onSelect: () => onDeleteColumn(column),
    },
  ]

  return (
    <section
      ref={ref}
      role='group'
      data-testid={`column-${column.id}`}
      className={cn(
        'flex max-h-full min-h-[180px] w-[calc(100vw-2rem)] min-w-[288px] shrink-0 snap-start flex-col rounded-xl border border-white/60 bg-surface/75 shadow-sm backdrop-blur-sm transition sm:w-[312px] dark:border-border',
        isDragging && 'opacity-60',
        isDropTarget && 'ring-2 ring-accent/40',
      )}
    >
      {/* Column header */}
      <header className='flex items-center gap-1.5 px-3 pb-2 pt-3'>
        {/* Column drag handle */}
        <button
          ref={handleRef}
          type='button'
          aria-label={`Drag ${column.title}`}
          title='Drag to move column'
          className='flex shrink-0 cursor-grab touch-none items-center justify-center rounded-md p-1 text-text-muted transition hover:bg-surface hover:text-text active:cursor-grabbing'
        >
          <span aria-hidden='true' className='text-base leading-none'>
            ⠿
          </span>
        </button>

        <h2 className='min-w-0 cursor-default truncate text-[13px] font-semibold text-text'>
          {column.title}
        </h2>

        <span className='rounded-full border border-border px-1.5 py-0.5 text-[10px] font-bold text-text-muted'>
          {column.tasks.length}
        </span>

        {/* Column actions */}
        <div className='ml-auto shrink-0'>
          <Menu
            className='border-transparent bg-transparent'
            label={`${column.title} actions`}
            trigger={<span aria-hidden='true'>⋯</span>}
            items={items}
          />
        </div>
      </header>

      {/* Task list / Drop area */}
      <div
        data-testid={`column-drag-${column.id}`}
        className='board-scroll min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-1'
      >
        {column.tasks.length === 0 ? (
          <div className='grid min-h-16 place-items-center rounded-lg border border-dashed border-border px-3 text-center text-[11px] text-text-muted'>
            Drop cards here
          </div>
        ) : (
          column.tasks.map((task, taskIndex) => (
            <TaskCard
              key={task.id}
              task={task}
              index={taskIndex}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
            />
          ))
        )}
      </div>

      {/* Add task */}
      <div className='border-t border-border/70 p-1.5'>
        <button
          type='button'
          onClick={() => onAddTask(column.id)}
          className='flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-left text-xs font-semibold text-text-muted transition hover:bg-surface hover:text-text'
        >
          <span aria-hidden='true'>＋</span>
          Add a card
        </button>
      </div>
    </section>
  )
}
