import type { BoardBackgroundValue } from './types'
import { findBackgroundPreset } from './presets'
import { findThreeBackground } from './three/registry'
import {
  parseBoardBackground as parseStoredBackground,
  readBoardBackground as readStoredBackground,
} from './storage'

export type {
  BoardBackgroundValue,
  PointerPosition,
  TaskFlowBackgroundPreset,
  TaskFlowThreeBackground,
  ThreeSceneFactory,
  ThreeSceneHandle,
} from './types'

export {
  BOARD_BACKGROUND_STORAGE_PREFIX,
  DEFAULT_BOARD_BACKGROUND,
  boardBackgroundStorageKey,
  writeBoardBackground,
} from './storage'

export { MAX_BOARD_IMAGE_BYTES, prepareLocalBackground } from './local-image'

export { TASKFLOW_BACKGROUNDS, findBackgroundPreset } from './presets'

export {
  TASKFLOW_THREE_BACKGROUNDS,
  findThreeBackground,
  loadThreeScene,
} from './three/registry'

const backgroundValidators = {
  hasPreset: (id: string) => Boolean(findBackgroundPreset(id)),
  hasThreeScene: (id: string) => Boolean(findThreeBackground(id)),
}

export function parseBoardBackground(raw: string | null): BoardBackgroundValue {
  return parseStoredBackground(raw, backgroundValidators)
}

export function readBoardBackground(
  storage: Pick<Storage, 'getItem'>,
  userId: number,
  boardId: number,
): BoardBackgroundValue {
  return readStoredBackground(storage, userId, boardId, backgroundValidators)
}
