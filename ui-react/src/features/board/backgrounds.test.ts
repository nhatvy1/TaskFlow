import { describe, expect, it, vi } from 'vitest'
import {
  boardBackgroundStorageKey,
  DEFAULT_BOARD_BACKGROUND,
  MAX_BOARD_IMAGE_BYTES,
  parseBoardBackground,
  prepareLocalBackground,
  readBoardBackground,
  writeBoardBackground,
} from './backgrounds'

function memoryStorage() {
  const values = new Map<string, string>()

  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
    has: (key: string) => values.has(key),
  }
}

describe('board backgrounds', () => {
  it('falls back to the default for missing or invalid values', () => {
    expect(parseBoardBackground(null)).toEqual(DEFAULT_BOARD_BACKGROUND)
    expect(parseBoardBackground('not json')).toEqual(DEFAULT_BOARD_BACKGROUND)
    expect(parseBoardBackground('{"kind":"preset","id":"unknown"}')).toEqual(
      DEFAULT_BOARD_BACKGROUND,
    )
    expect(parseBoardBackground('{"kind":"three","id":"unknown"}')).toEqual(
      DEFAULT_BOARD_BACKGROUND,
    )
    expect(
      parseBoardBackground('{"kind":"custom","dataUrl":"javascript:alert(1)"}'),
    ).toEqual(DEFAULT_BOARD_BACKGROUND)
  })

  it('parses supported preset, 3D and local backgrounds', () => {
    expect(parseBoardBackground('{"kind":"preset","id":"blue-hour"}')).toEqual({
      kind: 'preset',
      id: 'blue-hour',
    })
    expect(parseBoardBackground('{"kind":"three","id":"aurora"}')).toEqual({
      kind: 'three',
      id: 'aurora',
    })
    expect(
      parseBoardBackground(
        '{"kind":"custom","dataUrl":"data:image/webp;base64,AAAA","name":"desk.webp"}',
      ),
    ).toEqual({
      kind: 'custom',
      dataUrl: 'data:image/webp;base64,AAAA',
      name: 'desk.webp',
    })
  })

  it('stores backgrounds per user and board and removes defaults', () => {
    const storage = memoryStorage()

    writeBoardBackground(storage, 1, 7, { kind: 'three', id: 'mesh' })

    expect(readBoardBackground(storage, 1, 7)).toEqual({
      kind: 'three',
      id: 'mesh',
    })
    expect(readBoardBackground(storage, 2, 7)).toEqual(DEFAULT_BOARD_BACKGROUND)
    expect(storage.has(boardBackgroundStorageKey(1, 7))).toBe(true)

    writeBoardBackground(storage, 1, 7, DEFAULT_BOARD_BACKGROUND)
    expect(storage.has(boardBackgroundStorageKey(1, 7))).toBe(false)
  })

  it('rejects unsupported or oversized local images before processing', async () => {
    await expect(
      prepareLocalBackground(
        new File(['hello'], 'notes.txt', { type: 'text/plain' }),
      ),
    ).rejects.toThrow('Choose a JPG, PNG or WebP image.')

    const oversized = new File(['x'], 'huge.png', { type: 'image/png' })
    Object.defineProperty(oversized, 'size', {
      value: MAX_BOARD_IMAGE_BYTES + 1,
    })

    await expect(prepareLocalBackground(oversized)).rejects.toThrow(
      'Choose an image smaller than 12 MB.',
    )
  })

  it('surfaces storage quota errors so the UI can explain the failure', () => {
    const storage = {
      setItem: vi.fn(() => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      }),
      removeItem: vi.fn(),
    }

    expect(() =>
      writeBoardBackground(storage, 1, 7, { kind: 'preset', id: 'glacier' }),
    ).toThrow('Quota exceeded')
  })
})
