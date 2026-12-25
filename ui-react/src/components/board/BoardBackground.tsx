import {
  findBackgroundPreset,
  type BoardBackgroundValue,
} from '@/features/board/backgrounds'
import { BoardThreeBackground } from './BoardThreeBackground'

const IMAGE_OVERLAY =
  'pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,12,26,0.20)_0%,rgba(6,12,26,0.03)_42%,rgba(6,12,26,0.24)_100%)]'

export function BoardBackground({
  background,
}: {
  background: BoardBackgroundValue
}) {
  if (background.kind === 'default') {
    return null
  }

  if (background.kind === 'three') {
    return (
      <div
        aria-hidden='true'
        data-testid='board-background'
        data-background-kind='three'
        className='pointer-events-none absolute inset-0 overflow-hidden'
      >
        <BoardThreeBackground scene={background.id} />
        <div className='absolute inset-0 bg-[linear-gradient(180deg,rgba(6,12,26,0.08)_0%,rgba(6,12,26,0)_45%,rgba(6,12,26,0.18)_100%)] dark:bg-[linear-gradient(180deg,rgba(0,0,0,0.22)_0%,rgba(0,0,0,0)_45%,rgba(0,0,0,0.32)_100%)]' />
      </div>
    )
  }

  if (background.kind === 'preset') {
    const preset = findBackgroundPreset(background.id)

    if (!preset) {
      return null
    }

    return (
      <div
        aria-hidden='true'
        data-testid='board-background'
        data-background-kind='preset'
        className='pointer-events-none absolute inset-0 overflow-hidden'
      >
        <img
          src={preset.url}
          alt=''
          draggable={false}
          className='h-full w-full object-cover'
        />
        <div className={IMAGE_OVERLAY} />
      </div>
    )
  }

  return (
    <div
      aria-hidden='true'
      data-testid='board-background'
      data-background-kind='custom'
      className='pointer-events-none absolute inset-0 overflow-hidden'
    >
      <img
        src={background.dataUrl}
        alt=''
        draggable={false}
        className='h-full w-full object-cover'
      />
      <div className={IMAGE_OVERLAY} />
    </div>
  )
}
