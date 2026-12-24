import { useEffect, useRef } from 'react'
import { useTheme } from '@/hooks/useTheme'

interface BrandMarkSceneProps {
  className?: string
}

/**
 * Lazy Three.js brand mark: an extruded frosted-glass tile that sways slowly
 * and reacts to the pointer. Fails silently when WebGL is unavailable.
 */
export function BrandMarkScene({ className }: BrandMarkSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { theme } = useTheme()

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let disposed = false
    let teardown: (() => void) | undefined

    import('./brand-mark-runtime')
      .then(({ mountBrandMark }) => {
        if (disposed) return
        try {
          teardown = mountBrandMark(container, { theme })
        } catch {
          // WebGL unavailable — the CSS glow fallback still renders.
        }
      })
      .catch(() => {
        // Chunk failed to load — decorative only.
      })

    return () => {
      disposed = true
      teardown?.()
    }
  }, [theme])

  return (
    <div
      ref={containerRef}
      aria-hidden='true'
      className={`brand-mark-scene relative ${className ?? ''}`}
    />
  )
}
