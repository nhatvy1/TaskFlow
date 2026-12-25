import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { fetchBoards } from '@/features/workspace/queries'
import { SearchIcon } from '@/components/ui/icons'
import { cn } from '@/lib/cn'

function isMacPlatform() {
  if (typeof navigator === 'undefined') {
    return true
  }

  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
}

export function QuickSearch() {
  const { t } = useTranslation('layout')
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const boardsQuery = useQuery({
    queryKey: ['boards'],
    queryFn: fetchBoards,
    retry: false,
  })

  const boards = boardsQuery.data ?? []
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()

    if (!needle) {
      return boards.slice(0, 5)
    }

    return boards
      .filter((board) => board.name.toLowerCase().includes(needle))
      .slice(0, 6)
  }, [boards, query])

  useEffect(() => {
    function handleKeydown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'l') {
        event.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeydown)
    document.addEventListener('mousedown', handlePointerDown)

    return () => {
      window.removeEventListener('keydown', handleKeydown)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [])

  function goToBoard(boardId: number) {
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
    navigate(`/boards/${boardId}`)
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false)
      inputRef.current?.blur()
      return
    }

    if (!matches.length) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (index + 1) % matches.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => (index - 1 + matches.length) % matches.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const board = matches[activeIndex] ?? matches[0]
      if (board) {
        goToBoard(board.id)
      }
    }
  }

  return (
    <div ref={containerRef} className='relative mt-2.5'>
      <div className='sidebar-control flex h-9 items-center gap-2 rounded-full px-2.5'>
        <SearchIcon className='h-4 w-4 shrink-0 text-text-muted' />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          aria-label={t('quickSearch.ariaLabel')}
          placeholder={t('quickSearch.placeholder')}
          className='min-w-0 flex-1 bg-transparent text-[13px] font-medium tracking-[-0.01em] text-text outline-none placeholder:text-text-muted'
        />
        <kbd className='shrink-0 text-[11px] font-medium text-text-muted'>
          {isMacPlatform() ? '⌘L' : 'Ctrl L'}
        </kbd>
      </div>

      {open ? (
        <div className='absolute left-0 right-0 top-10 z-50 rounded-[12px] border border-border bg-surface p-1.5 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.22)]'>
          {boardsQuery.isLoading ? (
            <p className='px-2 py-2 text-xs text-text-muted'>
              {t('quickSearch.searching')}
            </p>
          ) : matches.length === 0 ? (
            <p className='px-2 py-2 text-xs text-text-muted'>
              {boards.length === 0
                ? t('quickSearch.noBoards')
                : t('quickSearch.noMatches', { query: query.trim() })}
            </p>
          ) : (
            <ul className='space-y-0.5'>
              {matches.map((board, index) => (
                <li key={board.id}>
                  <button
                    type='button'
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => goToBoard(board.id)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] font-medium text-text transition',
                      index === activeIndex
                        ? 'bg-surface-sunken'
                        : 'hover:bg-surface-sunken',
                    )}
                  >
                    <span className='truncate'>{board.name}</span>
                    <span className='shrink-0 text-[11px] font-normal text-text-muted'>
                      {t(`roles.${board.role}`)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
