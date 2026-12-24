import { DragDropProvider } from '@dnd-kit/react'
import type { DragEndEvent, DragOverEvent } from '@dnd-kit/react'
import type { FormEvent } from 'react'
import type { BoardColumn as BoardColumnType, BoardTask } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { BoardColumn } from './BoardColumn'

export function BoardCanvas({
  columns,
  onDragStart,
  onDragOver,
  onDragEnd,
  onAddTask,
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
  columns: BoardColumnType[]
  onDragStart: () => void
  onDragOver: (event: DragOverEvent) => void
  onDragEnd: (event: DragEndEvent) => void
  onAddTask: (columnId: number) => void
  onEditTask: (task: BoardTask) => void
  onDeleteTask: (task: BoardTask) => void
  onRenameColumn: (column: BoardColumnType) => void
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
  return (
    <DragDropProvider
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      <div className='board-canvas board-scroll flex min-h-0 flex-1 snap-x snap-mandatory items-start gap-3 overflow-x-auto px-4 py-4 sm:px-6 lg:snap-none'>
        {columns.map((column, index) => (
          <BoardColumn
            key={column.id}
            column={column}
            index={index}
            columnCount={columns.length}
            onAddTask={onAddTask}
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
            onRenameColumn={onRenameColumn}
            onDeleteColumn={onDeleteColumn}
            onMoveColumn={onMoveColumn}
          />
        ))}

        <div className='w-[calc(100vw-2rem)] min-w-[288px] shrink-0 snap-start sm:w-[312px]'>
          {addingColumn ? (
            <form
              onSubmit={onCreateColumn}
              className='rounded-xl border border-border bg-surface p-2.5 shadow-sm'
            >
              <input
                value={columnTitle}
                onChange={(event) => onColumnTitleChange(event.target.value)}
                maxLength={80}
                autoFocus
                placeholder='Column title'
                className='h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-sm outline-none placeholder:text-text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20'
              />
              <div className='mt-2 flex gap-1.5'>
                <Button type='submit' size='sm' loading={createPending}>
                  Add column
                </Button>
                <Button
                  type='button'
                  size='sm'
                  variant='secondary'
                  onClick={onCancelAddColumn}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <button
              type='button'
              onClick={onStartAddColumn}
              className='flex w-full items-center gap-2 rounded-xl border border-dashed border-border bg-surface/40 px-3 py-3 text-left text-xs font-semibold text-text-muted transition hover:border-border-strong hover:bg-surface hover:text-text'
            >
              ＋ Add another column
            </button>
          )}
        </div>
      </div>
    </DragDropProvider>
  )
}
