import { useEffect, useRef } from 'react'
import { useTheme } from '@/hooks/useTheme'

interface HeroSceneProps {
  className?: string
}

/**
 * Decorative Three.js layer for the home hero. Three.js is loaded on demand
 * (separate chunk) so it never weighs down the rest of the app, and the scene
 * fails silently when WebGL is unavailable.
 */
export function HeroScene({ className }: HeroSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { theme } = useTheme()

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let disposed = false
    let teardown: (() => void) | undefined

    import('./hero-scene-runtime')
      .then(({ mountHeroScene }) => {
        if (disposed) return
        try {
          teardown = mountHeroScene(container, { theme })
        } catch {
          // WebGL unavailable — the CSS aurora fallback still renders.
        }
      })
      .catch(() => {
        // Chunk failed to load — keep the static hero intact.
      })

    return () => {
      disposed = true
      teardown?.()
    }
  }, [theme])

  return <div ref={containerRef} aria-hidden='true' className={className} />
}
