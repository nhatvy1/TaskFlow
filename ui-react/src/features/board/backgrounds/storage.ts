import type { BoardBackgroundValue } from './types'

export const DEFAULT_BOARD_BACKGROUND: BoardBackgroundValue = {
  kind: 'default',
}
export const BOARD_BACKGROUND_STORAGE_PREFIX = 'pipeline.board-background'

export function boardBackgroundStorageKey(userId: number, boardId: number) {
  return `${BOARD_BACKGROUND_STORAGE_PREFIX}.${userId}.${boardId}`
}

export function parseBoardBackground(
  raw: string | null,
  validators: {
    hasPreset: (id: string) => boolean
    hasThreeScene: (id: string) => boolean
  },
): BoardBackgroundValue {
  if (!raw) {
    return DEFAULT_BOARD_BACKGROUND
  }

  try {
    const parsed: unknown = JSON.parse(raw)

    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_BOARD_BACKGROUND
    }

    const candidate = parsed as Record<string, unknown>

    if (
      candidate.kind === 'preset' &&
      typeof candidate.id === 'string' &&
      validators.hasPreset(candidate.id)
    ) {
      return { kind: 'preset', id: candidate.id }
    }

    if (
      candidate.kind === 'three' &&
      typeof candidate.id === 'string' &&
      validators.hasThreeScene(candidate.id)
    ) {
      return { kind: 'three', id: candidate.id }
    }

    if (
      candidate.kind === 'custom' &&
      typeof candidate.dataUrl === 'string' &&
      candidate.dataUrl.startsWith('data:image/') &&
      typeof candidate.name === 'string'
    ) {
      return {
        kind: 'custom',
        dataUrl: candidate.dataUrl,
        name: candidate.name,
      }
    }
  } catch {
    // Corrupt or outdated values fall back to the default board canvas.
  }

  return DEFAULT_BOARD_BACKGROUND
}

export function readBoardBackground(
  storage: Pick<Storage, 'getItem'>,
  userId: number,
  boardId: number,
  validators?: {
    hasPreset: (id: string) => boolean
    hasThreeScene: (id: string) => boolean
  },
): BoardBackgroundValue {
  try {
    return parseBoardBackground(
      storage.getItem(boardBackgroundStorageKey(userId, boardId)),
      validators ?? {
        hasPreset: () => true,
        hasThreeScene: () => true,
      },
    )
  } catch {
    return DEFAULT_BOARD_BACKGROUND
  }
}

export function writeBoardBackground(
  storage: Pick<Storage, 'setItem' | 'removeItem'>,
  userId: number,
  boardId: number,
  value: BoardBackgroundValue,
) {
  const key = boardBackgroundStorageKey(userId, boardId)

  if (value.kind === 'default') {
    storage.removeItem(key)
    return
  }

  storage.setItem(key, JSON.stringify(value))
}
