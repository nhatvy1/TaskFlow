import { useEffect } from 'react'

/**
 * One delegated pointer listener that gives every `[data-tilt]` card a subtle
 * 3D tilt + glare sheen (driven by CSS custom properties), without mounting a
 * listener per card. Automatically disabled for touch / reduced motion.
 */
export function useTiltDelegation() {
  useEffect(() => {
    if (
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    const MAX_TILT = 6.5
    let active: HTMLElement | null = null
    let frame = 0
    let lastEvent: PointerEvent | null = null

    const resetCard = (card: HTMLElement) => {
      card.classList.remove('is-tilting')
      card.style.setProperty('--rx', '0deg')
      card.style.setProperty('--ry', '0deg')
    }

    const apply = () => {
      frame = 0
      if (!active || !lastEvent) return
      const rect = active.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const px = Math.min(
        1,
        Math.max(0, (lastEvent.clientX - rect.left) / rect.width),
      )
      const py = Math.min(
        1,
        Math.max(0, (lastEvent.clientY - rect.top) / rect.height),
      )
      active.style.setProperty(
        '--rx',
        `${((py - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`,
      )
      active.style.setProperty(
        '--ry',
        `${((0.5 - px) * 2 * MAX_TILT).toFixed(2)}deg`,
      )
      active.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
      active.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    }

    const onPointerMove = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest?.(
        '[data-tilt]',
      ) as HTMLElement | null

      if (target !== active) {
        if (active) resetCard(active)
        active = target
        if (active) active.classList.add('is-tilting')
      }

      if (!active) return
      lastEvent = event
      if (!frame) frame = requestAnimationFrame(apply)
    }

    const onPointerOut = (event: PointerEvent) => {
      if (!active) return
      const related = event.relatedTarget as Node | null
      if (related && active.contains(related)) return
      resetCard(active)
      active = null
    }

    document.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerout', onPointerOut, { passive: true })

    return () => {
      cancelAnimationFrame(frame)
      if (active) resetCard(active)
      document.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerout', onPointerOut)
    }
  }, [])
}
