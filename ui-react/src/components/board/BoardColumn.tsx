import { useSortable } from '@dnd-kit/react/sortable'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { BoardColumn as BoardColumnType, BoardTask } from '@/lib/types'
import { cn } from '@/lib/cn'
import {
  CheckIcon,
  GripVerticalIcon,
  MoreHorizontalIcon,
  PlusIcon,
  XIcon,
} from '@/components/ui/icons'
import { Menu, type MenuItem } from '@/components/ui/menu'
import { TaskCard } from './TaskCard'

export interface QuickAddResult {
  ok: boolean
  error?: string
}

export function BoardColumn({
  boardName,
  column,
  index,
  columnCount,
  onQuickAddTask,
  onEditTask,
  onDeleteTask,
  onRenameColumn,
  onDeleteColumn,
  onMoveColumn,
}: {
  boardName: string
  column: BoardColumnType
  index: number
  columnCount: number
  onQuickAddTask: (columnId: number, title: string) => Promise<QuickAddResult>
  onEditTask: (task: BoardTask) => void
  onDeleteTask: (task: BoardTask) => void
  onRenameColumn: (column: BoardColumnType, title: string) => Promise<boolean>
  onDeleteColumn: (column: BoardColumnType) => void
  onMoveColumn: (column: BoardColumnType, direction: -1 | 1) => void
}) {
  const { t } = useTranslation('board')
  const { ref, handleRef, isDragging, isDropTarget } = useSortable({
    id: `column-${column.id}`,
    index,
    type: 'column',
    accept: ['task', 'column'],
    collisionPriority: 1,
    transition: { duration: 180 },
  })

  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [renameTitle, setRenameTitle] = useState(column.title)
  const [renamePending, setRenamePending] = useState(false)
  const renameInputRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const scrollAfterAddRef = useRef(false)

  useEffect(() => {
    if (adding) {
      inputRef.current?.focus()
    }
  }, [adding])

  useEffect(() => {
    if (renaming) {
      renameInputRef.current?.focus()
      renameInputRef.current?.select()
    }
  }, [renaming])

  useEffect(() => {
    if (!scrollAfterAddRef.current) {
      return
    }

    scrollAfterAddRef.current = false
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
    addButtonRef.current?.focus()
  }, [column.tasks.length])

  function scrollListToBottom() {
    requestAnimationFrame(() => {
      if (listRef.current) {
        listRef.current.scrollTop = listRef.current.scrollHeight
      }
    })
  }

  function openComposer() {
    setAdding(true)
    setLocalError(null)
    scrollListToBottom()
  }

  function closeComposer() {
    if (pending) {
      return
    }

    setAdding(false)
    setTitle('')
    setLocalError(null)
  }

  async function handleQuickAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (pending) {
      return
    }

    const value = title.trim()

    if (!value) {
      setLocalError(t('validation.taskTitleRequired'))
      return
    }

    setLocalError(null)
    setPending(true)
    const result = await onQuickAddTask(column.id, value)
    setPending(false)

    if (!result.ok) {
      setLocalError(result.error ?? t('errors.addTask'))
      return
    }

    scrollAfterAddRef.current = true
    setAdding(false)
    setTitle('')
    setLocalError(null)
  }

  function startRename() {
    setRenameTitle(column.title)
    setRenaming(true)
  }

  function cancelRename() {
    if (renamePending) {
      return
    }

    setRenaming(false)
    setRenameTitle(column.title)
  }

  async function handleRenameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (renamePending) {
      return
    }

    const nextTitle = renameTitle.trim()

    if (!nextTitle) {
      return
    }

    if (nextTitle === column.title) {
      setRenaming(false)
      return
    }

    setRenamePending(true)
    const ok = await onRenameColumn(column, nextTitle)
    setRenamePending(false)

    if (ok) {
      setRenaming(false)
    }
  }

  const items: MenuItem[] = [
    {
      id: 'rename',
      label: t('menu.renameColumn'),
      onSelect: startRename,
    },
    ...(index > 0
      ? [
          {
            id: 'move-left',
            label: t('menu.moveLeft'),
            onSelect: () => onMoveColumn(column, -1),
          },
        ]
      : []),
    ...(index < columnCount - 1
      ? [
          {
            id: 'move-right',
            label: t('menu.moveRight'),
            onSelect: () => onMoveColumn(column, 1),
          },
        ]
      : []),
    {
      id: 'delete',
      label: t('menu.deleteColumn'),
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
        'board-column flex max-h-full min-h-0 w-[273px] min-w-[273px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] pt-3 transition',
        isDragging && 'opacity-60',
        isDropTarget && 'ring-2 ring-accent/60',
      )}
    >
      {/* Column header */}
      <header className='flex min-h-5 shrink-0 items-center justify-between gap-1 px-3'>
        {renaming ? (
          <form
            onSubmit={handleRenameSubmit}
            className='flex w-full min-w-0 items-center gap-1 pl-0.5'
          >
            <input
              ref={renameInputRef}
              value={renameTitle}
              onChange={(event) => setRenameTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  cancelRename()
                }
              }}
              disabled={renamePending}
              maxLength={80}
              aria-label={t('column.titleLabel')}
              placeholder={t('column.titleLabel')}
              className='h-7 min-w-0 flex-1 rounded-[8px] border border-accent bg-surface px-2 text-sm font-medium text-text outline-none ring-2 ring-accent/15 disabled:opacity-60'
            />
            <button
              type='submit'
              aria-label={t('column.saveName')}
              disabled={renamePending || !renameTitle.trim()}
              className='grid h-6 w-6 shrink-0 place-items-center rounded-md bg-accent text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#07172b]'
            >
              {renamePending ? (
                <span
                  aria-hidden='true'
                  className='h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent'
                />
              ) : (
                <CheckIcon className='h-3.5 w-3.5' />
              )}
            </button>
            <button
              type='button'
              aria-label={t('column.cancelRename')}
              onClick={cancelRename}
              disabled={renamePending}
              className='grid h-6 w-6 shrink-0 place-items-center rounded-md text-text-muted transition hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-40'
            >
              <XIcon className='h-3.5 w-3.5' />
            </button>
          </form>
        ) : (
          <>
            <div className='flex min-w-0 items-center gap-1.5'>
              <button
                ref={handleRef}
                type='button'
                aria-label={t('aria.dragColumn', { title: column.title })}
                title={t('column.dragToMove')}
                className='-ml-1 flex h-5 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-border-strong transition hover:bg-surface-elevated hover:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 active:cursor-grabbing'
              >
                <GripVerticalIcon className='h-3.5 w-3.5' />
              </button>
              <h2 className='truncate text-sm font-medium leading-5 text-text'>
                {column.title}
              </h2>
              <span className='shrink-0 text-xs font-medium tabular-nums text-text-muted'>
                {column.tasks.length}
              </span>
            </div>

            <div className='flex shrink-0 items-center gap-0.5'>
              <button
                type='button'
                onClick={openComposer}
                aria-label={t('aria.addCardToColumn', { column: column.title })}
                title={t('column.addCard')}
                className='grid h-6 w-6 place-items-center rounded-md text-text-muted transition hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
              >
                <PlusIcon className='h-4 w-4' />
              </button>
              <Menu
                className='h-6 w-6 text-text-muted hover:bg-surface-elevated hover:text-text'
                label={t('aria.columnActions', { column: column.title })}
                trigger={<MoreHorizontalIcon className='h-4 w-4' />}
                items={items}
              />
            </div>
          </>
        )}
      </header>

      {/* Task list / Drop area */}
      <div
        ref={listRef}
        data-testid={`column-drag-${column.id}`}
        className='board-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1.5 pb-2 pt-2'
      >
        {column.tasks.length === 0 ? (
          <div className='grid min-h-16 place-items-center rounded-[12px] border border-dashed border-border-strong bg-surface/60 px-3 text-center text-xs text-text-muted'>
            {t('column.dropCards')}
          </div>
        ) : (
          column.tasks.map((task, taskIndex) => (
            <TaskCard
              key={task.id}
              boardName={boardName}
              columnTitle={column.title}
              task={task}
              index={taskIndex}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
            />
          ))
        )}
      </div>

      {/* Pinned quick-add footer */}
      <div className='relative z-10 shrink-0 px-1.5 pb-2 pt-1.5'>
        {adding ? (
          <form
            onSubmit={handleQuickAdd}
            className='rounded-[12px] bg-surface p-2 shadow-[0_1px_1px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.04] dark:ring-white/[0.06]'
          >
            <input
              ref={inputRef}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                if (localError) {
                  setLocalError(null)
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  closeComposer()
                }
              }}
              maxLength={120}
              autoFocus
              aria-label={t('aria.cardTitleForColumn', {
                column: column.title,
              })}
              placeholder={t('column.cardTitlePlaceholder')}
              className='h-8 w-full rounded-[8px] border border-border bg-surface px-2 text-[13px] text-text outline-none transition placeholder:text-text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/15'
            />
            {localError ? (
              <p
                role='alert'
                className='mt-1.5 text-[11px] font-medium text-danger'
              >
                {localError}
              </p>
            ) : null}
            <div className='mt-2 flex items-center gap-1.5'>
              <button
                type='submit'
                disabled={pending || !title.trim()}
                className='inline-flex h-7 items-center justify-center gap-1.5 rounded-[8px] bg-accent px-2.5 text-xs font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#07172b]'
              >
                {pending ? (
                  <span
                    aria-hidden='true'
                    className='h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent'
                  />
                ) : null}
                {t('column.addCardSubmit')}
              </button>
              <button
                type='button'
                onClick={closeComposer}
                disabled={pending}
                aria-label={t('column.cancelAddCard')}
                className='grid h-7 w-7 place-items-center rounded-[8px] text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-50'
              >
                <XIcon className='h-3.5 w-3.5' />
              </button>
            </div>
          </form>
        ) : (
          <button
            ref={addButtonRef}
            type='button'
            onClick={openComposer}
            className='relative z-10 flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-border bg-surface px-3 text-[13px] font-medium text-text shadow-[0_4px_12px_rgba(0,0,0,0.10),0_1px_2px_rgba(0,0,0,0.06)] transition hover:-translate-y-px hover:border-border-strong hover:bg-surface hover:shadow-[0_8px_18px_rgba(0,0,0,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
          >
            <PlusIcon className='h-4 w-4 shrink-0 text-text-muted' />
            {t('column.addCard')}
          </button>
        )}
      </div>
    </section>
  )
}
