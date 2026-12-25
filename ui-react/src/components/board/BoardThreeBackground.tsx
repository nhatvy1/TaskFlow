import { useEffect, useRef } from 'react'
import {
  findThreeBackground,
  loadThreeScene,
} from '@/features/board/backgrounds'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/cn'

export function BoardThreeBackground({ scene }: { scene: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { theme } = useTheme()
  const definition = findThreeBackground(scene)

  useEffect(() => {
    const container = containerRef.current

    if (!container) {
      return
    }

    let disposed = false
    let teardown: (() => void) | undefined

    Promise.all([
      loadThreeScene(scene),
      import('@/features/board/backgrounds/three/mount'),
    ])
      .then(([{ createScene }, { mountThreeScene }]) => {
        if (disposed) {
          return
        }

        try {
          teardown = mountThreeScene(container, {
            theme,
            handle: createScene(theme),
          })
        } catch {
          // WebGL is unavailable; the CSS fallback gradient stays visible.
        }
      })
      .catch(() => {
        // The scene chunk failed to load; keep the fallback gradient.
      })

    return () => {
      disposed = true
      teardown?.()
    }
  }, [scene, theme])

  const fallbackClass =
    scene === 'aurora'
      ? 'board-three-fallback-aurora'
      : scene === 'mesh'
        ? 'board-three-fallback-mesh'
        : undefined

  return (
    <div
      className={cn('absolute inset-0 overflow-hidden', fallbackClass)}
      style={
        fallbackClass || !definition
          ? undefined
          : { background: definition.preview }
      }
    >
      <div ref={containerRef} aria-hidden='true' className='absolute inset-0' />
    </div>
  )
}
