import { useCallback, useEffect, useState } from 'react'

const STARRED_BOARDS_KEY = 'pipeline.starred-boards'

function readStarredBoards(): number[] {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(STARRED_BOARDS_KEY) ?? '[]',
    )

    if (!Array.isArray(parsed)) {
      return []
    }

    return parsed.filter(
      (value): value is number =>
        typeof value === 'number' && Number.isInteger(value),
    )
  } catch {
    return []
  }
}

function writeStarredBoards(ids: number[]) {
  try {
    window.localStorage.setItem(STARRED_BOARDS_KEY, JSON.stringify(ids))
  } catch {
    // Storage can be unavailable in private browsing; stars stay in memory.
  }
}

export function useStarredBoards() {
  const [starredIds, setStarredIds] = useState<number[]>(readStarredBoards)

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STARRED_BOARDS_KEY) {
        setStarredIds(readStarredBoards())
      }
    }

    window.addEventListener('storage', handleStorage)

    return () => {
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const isStarred = useCallback(
    (boardId: number) => starredIds.includes(boardId),
    [starredIds],
  )

  const toggleStar = useCallback((boardId: number) => {
    setStarredIds((current) => {
      const next = current.includes(boardId)
        ? current.filter((id) => id !== boardId)
        : [...current, boardId]
      writeStarredBoards(next)
      return next
    })
  }, [])

  return { isStarred, toggleStar }
}
