import { DragDropProvider } from '@dnd-kit/react'
import type { DragEndEvent, DragOverEvent } from '@dnd-kit/react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { BoardColumn as BoardColumnType, BoardTask } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { PlusIcon } from '@/components/ui/icons'
import { BoardColumn, type QuickAddResult } from './BoardColumn'

export function BoardCanvas({
  boardName,
  columns,
  onDragStart,
  onDragOver,
  onDragEnd,
  onQuickAddTask,
  onEditTask,
  onDeleteTask,
  onRenameColumn,
  onDeleteColumn,
  onMoveColumn,
  addingColumn,
  columnTitle,
  onColumnTitleChange,
  onStartAddColumn,
  onCancelAddColumn,
  onCreateColumn,
  createPending,
}: {
  boardName: string
  columns: BoardColumnType[]
  onDragStart: () => void
  onDragOver: (event: DragOverEvent) => void
  onDragEnd: (event: DragEndEvent) => void
  onQuickAddTask: (columnId: number, title: string) => Promise<QuickAddResult>
  onEditTask: (task: BoardTask) => void
  onDeleteTask: (task: BoardTask) => void
  onRenameColumn: (column: BoardColumnType, title: string) => Promise<boolean>
  onDeleteColumn: (column: BoardColumnType) => void
  onMoveColumn: (column: BoardColumnType, direction: -1 | 1) => void
  addingColumn: boolean
  columnTitle: string
  onColumnTitleChange: (value: string) => void
  onStartAddColumn: () => void
  onCancelAddColumn: () => void
  onCreateColumn: (event: FormEvent<HTMLFormElement>) => void
  createPending: boolean
}) {
  const { t } = useTranslation('board')

  return (
    <DragDropProvider
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      <div className='board-canvas board-scroll relative z-10 flex min-h-0 flex-1 snap-x snap-mandatory items-start gap-2 overflow-x-auto px-4 pb-4 pt-4 sm:px-6 sm:pb-5 lg:px-7 lg:snap-none'>
        {columns.map((column, index) => (
          <BoardColumn
            key={column.id}
            boardName={boardName}
            column={column}
            index={index}
            columnCount={columns.length}
            onQuickAddTask={onQuickAddTask}
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
            onRenameColumn={onRenameColumn}
            onDeleteColumn={onDeleteColumn}
            onMoveColumn={onMoveColumn}
          />
        ))}

        <div className='w-[273px] min-w-[273px] shrink-0 snap-start'>
          {addingColumn ? (
            <form
              onSubmit={onCreateColumn}
              className='rounded-[20px] bg-surface-sunken p-2.5'
            >
              <input
                value={columnTitle}
                onChange={(event) => onColumnTitleChange(event.target.value)}
                maxLength={80}
                autoFocus
                aria-label={t('column.titleLabel')}
                placeholder={t('column.titleLabel')}
                className='h-9 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-text outline-none transition placeholder:text-text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/15'
              />
              <div className='mt-2.5 flex gap-2'>
                <Button type='submit' size='sm' loading={createPending}>
                  {t('column.addColumn')}
                </Button>
                <Button
                  type='button'
                  size='sm'
                  variant='secondary'
                  onClick={onCancelAddColumn}
                >
                  {t('actions.cancel')}
                </Button>
              </div>
            </form>
          ) : (
            <button
              type='button'
              onClick={onStartAddColumn}
              className='flex h-11 w-full items-center gap-2 rounded-[20px] border border-dashed border-border-strong bg-surface-sunken/60 px-4 text-left text-sm font-medium text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
            >
              <PlusIcon className='h-4 w-4' />
              {t('column.addColumn')}
            </button>
          )}
        </div>
      </div>
    </DragDropProvider>
  )
}
