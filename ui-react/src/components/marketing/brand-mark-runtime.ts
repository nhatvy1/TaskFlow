import * as THREE from 'three'
import type { Theme } from '@/lib/theme'
import { MARK_BAR_PATH, MARK_TAIL_PATH } from '@/components/ui/brand-paths'
import {
  createRadialTexture,
  createSlabKit,
  roundedRectPath,
} from './three-kit'

/**
 * Floating 3D version of the TaskFlow brand mark: a frosted blue glass tile
 * with the white ribbon-T monogram, tilted and slowly swaying above a soft
 * glow, with a few pastel chips orbiting around it.
 */
export function mountBrandMark(
  container: HTMLElement,
  { theme }: { theme: Theme },
): () => void {
  const dark = theme === 'dark'
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.98

  const canvas = renderer.domElement
  canvas.className = 'block h-full w-full'
  canvas.setAttribute('aria-hidden', 'true')
  container.appendChild(canvas)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40)
  camera.position.set(0, 0, 5.4)

  // --- Lights -------------------------------------------------------------
  scene.add(
    new THREE.HemisphereLight(
      dark ? '#b9d8ff' : '#ffffff',
      dark ? '#0b1020' : '#dbe9ff',
      dark ? 1.2 : 1.5,
    ),
  )
  const keyLight = new THREE.DirectionalLight('#ffffff', dark ? 2.1 : 2.1)
  keyLight.position.set(4, 6, 8)
  scene.add(keyLight)
  const rimLight = new THREE.DirectionalLight('#7cc4ff', dark ? 1.8 : 1.2)
  rimLight.position.set(-6, 1, 5)
  scene.add(rimLight)

  // --- Textures -----------------------------------------------------------
  const textures: THREE.Texture[] = []
  const registerTexture = (tex: THREE.CanvasTexture) => {
    textures.push(tex)
  }

  const blobTex = createRadialTexture(
    [
      [0, 'rgba(255,255,255,0.85)'],
      [0.45, 'rgba(255,255,255,0.28)'],
      [1, 'rgba(255,255,255,0)'],
    ],
    128,
    registerTexture,
  )

  const chipTex = (() => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')
    if (!ctx) throw new Error('2D canvas unavailable')
    ctx.shadowColor = 'rgba(255,255,255,1)'
    ctx.shadowBlur = 8
    ctx.fillStyle = '#ffffff'
    roundedRectPath(ctx, 14, 14, 36, 36, 12)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fill()
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    registerTexture(tex)
    return tex
  })()

  // --- Backdrop halo ------------------------------------------------------
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: blobTex,
      color: dark ? '#2f7fe0' : '#7cc4ff',
      transparent: true,
      opacity: dark ? 0.55 : 0.36,
      depthWrite: false,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: false,
    }),
  )
  halo.position.set(0, 0.05, -1.8)
  halo.scale.setScalar(4.8)
  halo.renderOrder = -5
  scene.add(halo)

  // --- Brand mark ---------------------------------------------------------
  const slabKit = createSlabKit()
  const slab = slabKit.slab

  const mark = new THREE.Group()
  scene.add(mark)

  // Soft glass frame behind the blue tile
  const frame = new THREE.Mesh(
    slab(1.82, 1.82, 0.46, 0.04),
    new THREE.MeshPhysicalMaterial({
      color: dark ? '#8fc2ff' : '#cfe7ff',
      transparent: true,
      opacity: dark ? 0.16 : 0.55,
      roughness: 0.1,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      depthWrite: false,
    }),
  )
  frame.position.z = -0.17
  frame.renderOrder = -1
  mark.add(frame)

  // Blue rounded tile
  const base = new THREE.Mesh(
    slab(1.5, 1.5, 0.38, 0.16),
    new THREE.MeshPhysicalMaterial({
      color: '#0074f8',
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      emissive: '#0059d6',
      emissiveIntensity: dark ? 0.34 : 0.24,
    }),
  )
  mark.add(base)

  // White ribbon-T glyph (scaled from the 32x32 SVG mark)
  const glyphCanvas = document.createElement('canvas')
  glyphCanvas.width = glyphCanvas.height = 512
  const glyphCtx = glyphCanvas.getContext('2d')
  if (glyphCtx) {
    glyphCtx.scale(16, 16)
    glyphCtx.fillStyle = '#ffffff'
    glyphCtx.fill(new Path2D(MARK_TAIL_PATH))
    glyphCtx.fill(new Path2D(MARK_BAR_PATH))
  }
  const glyphTexture = new THREE.CanvasTexture(glyphCanvas)
  glyphTexture.colorSpace = THREE.SRGBColorSpace
  glyphTexture.anisotropy = renderer.capabilities.getMaxAnisotropy()
  registerTexture(glyphTexture)

  const glyph = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: glyphTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  glyph.position.z = 0.2
  glyph.renderOrder = 2
  mark.add(glyph)

  // --- Orbiting pastel chips ---------------------------------------------
  const chipColors = [
    '#ffb020',
    '#ff7a90',
    '#2fc48a',
    '#8b7cff',
    '#3b9eff',
    '#ffd166',
  ]
  const chips = chipColors.map((color, index) => {
    const material = new THREE.SpriteMaterial({
      map: chipTex,
      color,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      toneMapped: false,
    })
    const sprite = new THREE.Sprite(material)
    const scale = 0.12 + (index % 3) * 0.045
    sprite.scale.setScalar(scale)
    material.rotation = index * 0.7
    scene.add(sprite)
    return {
      sprite,
      material,
      phase: index * 1.07 + 0.4,
      radiusX: 1.22 + (index % 3) * 0.14,
      radiusY: 0.82 + (index % 2) * 0.22,
      speed: 0.5 + (index % 4) * 0.12,
      spin: (index % 2 === 0 ? 1 : -1) * (0.4 + index * 0.05),
    }
  })

  // --- Pointer interaction -------------------------------------------------
  const pointerTarget = { x: 0, y: 0 }
  const pointerCurrent = { x: 0, y: 0 }

  const handlePointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    const rect = container.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    pointerTarget.x = Math.min(
      1,
      Math.max(-1, ((event.clientX - rect.left) / rect.width) * 2 - 1),
    )
    pointerTarget.y = Math.min(
      1,
      Math.max(-1, ((event.clientY - rect.top) / rect.height) * 2 - 1),
    )
  }
  const handlePointerLeave = () => {
    pointerTarget.x = 0
    pointerTarget.y = 0
  }

  // --- Layout & animation --------------------------------------------------
  const baseHaloOpacity = dark ? 0.55 : 0.36

  const layout = () => {
    const w = Math.max(1, container.clientWidth)
    const h = Math.max(1, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.z = 5.4 / Math.min(1, camera.aspect)
    camera.updateProjectionMatrix()
  }

  const applyFrame = (t: number, intro: number) => {
    const ease = 1 - Math.pow(1 - intro, 3)

    mark.rotation.y = -0.42 + Math.sin(t * 0.55) * 0.5 + pointerCurrent.x * 0.34
    mark.rotation.x = 0.13 + Math.sin(t * 0.37) * 0.06 - pointerCurrent.y * 0.22
    mark.rotation.z = -0.04 + Math.sin(t * 0.31) * 0.03
    mark.position.y = Math.sin(t * 0.75) * 0.09
    mark.scale.setScalar(0.82 + 0.18 * ease)

    halo.material.opacity = baseHaloOpacity * (0.92 + Math.sin(t * 0.9) * 0.08)
    const haloScale = 4.8 * (0.96 + 0.04 * ease)
    halo.scale.setScalar(haloScale)

    for (const chip of chips) {
      const angle = t * chip.speed + chip.phase
      chip.sprite.position.set(
        Math.cos(angle) * chip.radiusX,
        Math.sin(angle * 1.15) * chip.radiusY,
        Math.sin(angle * 0.8) * 0.55 - 0.1,
      )
      chip.sprite.material.rotation = t * chip.spin + chip.phase
    }
  }

  layout()

  if (reduced) {
    applyFrame(1.4, 1)
    renderer.render(scene, camera)
  } else {
    applyFrame(0, 0)
    renderer.render(scene, camera)
  }

  let raf = 0
  let disposed = false
  let elapsed = 0
  let appear = 0
  let inView = true
  let pageVisible = !document.hidden
  let last = performance.now()

  const tick = (now: number) => {
    if (disposed) return
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    if (!inView || !pageVisible) return

    elapsed += dt
    appear = Math.min(1, appear + dt / 0.95)

    const k = 1 - Math.exp(-dt * 5)
    pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * k
    pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * k

    applyFrame(elapsed, appear)
    renderer.render(scene, camera)
  }

  const resizeObserver = new ResizeObserver(() => {
    layout()
    if (reduced) renderer.render(scene, camera)
  })
  resizeObserver.observe(container)

  const intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries[0]
    inView = entry ? entry.isIntersecting : true
  })
  intersectionObserver.observe(canvas)

  const handleVisibility = () => {
    pageVisible = !document.hidden
    last = performance.now()
  }

  if (!reduced) {
    container.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    })
    container.addEventListener('pointerleave', handlePointerLeave)
    document.addEventListener('visibilitychange', handleVisibility)
    raf = requestAnimationFrame(tick)
  }

  return () => {
    disposed = true
    cancelAnimationFrame(raf)
    resizeObserver.disconnect()
    intersectionObserver.disconnect()
    container.removeEventListener('pointermove', handlePointerMove)
    container.removeEventListener('pointerleave', handlePointerLeave)
    document.removeEventListener('visibilitychange', handleVisibility)

    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const material = mesh.material as
        THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(material)) {
        material.forEach((m) => m.dispose())
      } else {
        material?.dispose()
      }
    })
    slabKit.dispose()
    textures.forEach((tex) => tex.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}
