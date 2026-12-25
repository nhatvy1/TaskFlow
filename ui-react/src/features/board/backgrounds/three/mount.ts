import * as THREE from 'three'
import type { Theme } from '@/lib/theme'
import type { PointerPosition, ThreeSceneHandle } from '../types'

export interface MountThreeSceneOptions {
  theme: Theme
  handle: ThreeSceneHandle
}

/**
 * Shared renderer/lifecycle runner for every Three.js board background.
 * Scenes only provide a scene graph + update/resize/dispose hooks.
 */
export function mountThreeScene(
  container: HTMLElement,
  { theme, handle }: MountThreeSceneOptions,
): () => void {
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = theme === 'dark' ? 1.05 : 1

  const canvas = renderer.domElement
  canvas.className = 'block h-full w-full'
  canvas.setAttribute('aria-hidden', 'true')
  container.appendChild(canvas)

  const pointerTarget: PointerPosition = { x: 0, y: 0 }
  const pointerCurrent: PointerPosition = { x: 0, y: 0 }

  const draw = () => {
    renderer.render(handle.scene, handle.camera)
  }

  const resize = () => {
    const width = Math.max(1, container.clientWidth)
    const height = Math.max(1, container.clientHeight)
    renderer.setSize(width, height, false)
    handle.resize(width, height)
    if (reducedMotion) {
      handle.update(0.6, { x: 0, y: 0 })
      draw()
    }
  }

  const handlePointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect()
    const width = rect.width || window.innerWidth || 1
    const height = rect.height || window.innerHeight || 1
    const relativeX = (event.clientX - rect.left) / width
    const relativeY = (event.clientY - rect.top) / height
    pointerTarget.x = clamp((relativeX - 0.5) * 2, -1, 1)
    pointerTarget.y = clamp((relativeY - 0.5) * 2, -1, 1)
  }

  let frame = 0
  let elapsed = 0
  let last = performance.now()

  const renderFrame = (now: number) => {
    const delta = Math.min(0.05, (now - last) / 1000)
    last = now
    elapsed += delta
    pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.045
    pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.045
    handle.update(elapsed, pointerCurrent)
    draw()
    frame = requestAnimationFrame(renderFrame)
  }

  const start = () => {
    if (frame || reducedMotion || document.hidden) {
      return
    }
    last = performance.now()
    frame = requestAnimationFrame(renderFrame)
  }

  const stop = () => {
    if (frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }

  const handleVisibility = () => {
    if (document.hidden) {
      stop()
    } else {
      start()
    }
  }

  resize()
  handle.update(0.6, { x: 0, y: 0 })
  draw()

  let resizeObserver: ResizeObserver | undefined

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)
  } else {
    window.addEventListener('resize', resize)
  }

  if (!reducedMotion) {
    window.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    })
    document.addEventListener('visibilitychange', handleVisibility)
    start()
  }

  return () => {
    stop()
    window.removeEventListener('pointermove', handlePointerMove)
    document.removeEventListener('visibilitychange', handleVisibility)
    window.removeEventListener('resize', resize)
    resizeObserver?.disconnect()
    handle.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
