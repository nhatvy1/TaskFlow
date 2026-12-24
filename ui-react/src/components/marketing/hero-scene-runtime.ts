import * as THREE from 'three'
import type { Theme } from '@/lib/theme'
import {
  createRadialTexture,
  createSlabKit,
  mulberry32,
  roundedRectPath,
} from './three-kit'

/**
 * Lazy-loaded Three.js scene for the marketing hero.
 *
 * Concept: "Tasks in flow" — three frosted-glass kanban columns with task
 * cards, connected by glowing arcs along which light particles travel. The
 * whole cluster floats, reacts to the pointer, and adapts to light / dark.
 *
 * The scene is intentionally dependency-free (no react-three-fiber) so the
 * main bundle stays untouched and Three.js is only fetched on the home page.
 */

export interface MountHeroSceneOptions {
  theme: Theme
}

interface Palette {
  glassColor: string
  glassOpacity: number
  glassEmissive: string
  glassEmissiveIntensity: number
  cardColor: string
  cardOpacity: number
  cardEmissive: string
  cardEmissiveIntensity: number
  shadowColor: string
  shadowOpacity: number
  barColor: string
  barOpacity: number
  tags: string[]
  strip: string
  liveDot: string
  curve: string
  curveOpacity: number
  lineBlend: THREE.Blending
  orbColor: string
  orbBlend: THREE.Blending
  bokeh: Array<{ color: string; opacity: number; blend: THREE.Blending }>
  confetti: string[]
  confettiOpacity: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  keyIntensity: number
  rimColor: string
  rimIntensity: number
  exposure: number
}

const LIGHT_PALETTE: Palette = {
  glassColor: '#eef5ff',
  glassOpacity: 0.62,
  glassEmissive: '#ffffff',
  glassEmissiveIntensity: 0.12,
  cardColor: '#ffffff',
  cardOpacity: 0.97,
  cardEmissive: '#ffffff',
  cardEmissiveIntensity: 0.06,
  shadowColor: '#6b9dd6',
  shadowOpacity: 0.26,
  barColor: '#c3d3e8',
  barOpacity: 0.9,
  tags: ['#0083ff', '#ffb020', '#ff7a90', '#2fc48a', '#8b7cff'],
  strip: '#0083ff',
  liveDot: '#35c98a',
  curve: '#4fa8ff',
  curveOpacity: 0.45,
  lineBlend: THREE.NormalBlending,
  orbColor: '#2e9bff',
  orbBlend: THREE.NormalBlending,
  bokeh: [
    { color: '#8cc8ff', opacity: 0.5, blend: THREE.NormalBlending },
    { color: '#c4b5ff', opacity: 0.42, blend: THREE.NormalBlending },
    { color: '#ffe0a6', opacity: 0.45, blend: THREE.NormalBlending },
  ],
  confetti: ['#0083ff', '#5fb3ff', '#ffc857', '#ff8fa3', '#6fe0b0', '#b8a7ff'],
  confettiOpacity: 0.82,
  hemiSky: '#ffffff',
  hemiGround: '#dbe9ff',
  hemiIntensity: 2.1,
  keyIntensity: 2.9,
  rimColor: '#9ad0ff',
  rimIntensity: 1.5,
  exposure: 1.0,
}

const DARK_PALETTE: Palette = {
  glassColor: '#16233a',
  glassOpacity: 0.58,
  glassEmissive: '#0d1f3d',
  glassEmissiveIntensity: 0.55,
  cardColor: '#22314b',
  cardOpacity: 0.94,
  cardEmissive: '#10223f',
  cardEmissiveIntensity: 0.6,
  shadowColor: '#000000',
  shadowOpacity: 0.4,
  barColor: '#5b6f90',
  barOpacity: 0.75,
  tags: ['#3b9eff', '#ffc14d', '#ff8fa3', '#3ddc97', '#a291ff'],
  strip: '#3b9eff',
  liveDot: '#3ddc97',
  curve: '#4fa8ff',
  curveOpacity: 0.55,
  lineBlend: THREE.AdditiveBlending,
  orbColor: '#5cb8ff',
  orbBlend: THREE.AdditiveBlending,
  bokeh: [
    { color: '#2f7fe0', opacity: 0.42, blend: THREE.AdditiveBlending },
    { color: '#7c6cff', opacity: 0.32, blend: THREE.AdditiveBlending },
    { color: '#ffb85c', opacity: 0.2, blend: THREE.AdditiveBlending },
  ],
  confetti: ['#3b9eff', '#7cc4ff', '#ffc857', '#ff8fa3', '#6fe0b0', '#b8a7ff'],
  confettiOpacity: 0.88,
  hemiSky: '#b9d8ff',
  hemiGround: '#0b1020',
  hemiIntensity: 1.5,
  keyIntensity: 2.4,
  rimColor: '#7cc4ff',
  rimIntensity: 2.0,
  exposure: 1.05,
}

// ---------------------------------------------------------------------------
// Scene layout constants
// ---------------------------------------------------------------------------

const COL_WIDTH = 1.5
const COL_HEIGHT = 2.35
const CARD_WIDTH = 1.2
const CARD_HEIGHT = 0.46

const COLUMNS: Array<{
  x: number
  y: number
  z: number
  ry: number
  rz: number
  cards: number
}> = [
  { x: -2.1, y: -0.22, z: -0.5, ry: 0.3, rz: 0.035, cards: 3 },
  { x: 0.0, y: 0.26, z: 0.32, ry: 0.06, rz: -0.015, cards: 2 },
  { x: 2.08, y: -0.06, z: -0.28, ry: -0.22, rz: -0.035, cards: 3 },
]

const BOKEH: Array<{
  x: number
  y: number
  z: number
  size: number
  index: number
}> = [
  { x: -1.4, y: 1.2, z: -2.4, size: 6.2, index: 0 },
  { x: 2.5, y: -1.2, z: -2.2, size: 5.4, index: 1 },
  { x: 3.4, y: 1.5, z: -2.6, size: 4.2, index: 2 },
  { x: -2.7, y: -1.6, z: -2.0, size: 3.8, index: 0 },
]

// ---------------------------------------------------------------------------
// Mount
// ---------------------------------------------------------------------------

export function mountHeroScene(
  container: HTMLElement,
  { theme }: MountHeroSceneOptions,
): () => void {
  const palette = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = palette.exposure

  const canvas = renderer.domElement
  canvas.className = 'block h-full w-full'
  canvas.setAttribute('aria-hidden', 'true')
  container.appendChild(canvas)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60)
  camera.position.set(0, 0, 12.5)

  const root = new THREE.Group()
  scene.add(root)

  const pose = new THREE.Group()
  pose.rotation.set(-0.08, 0.17, -0.02)
  root.add(pose)

  // --- Lights -------------------------------------------------------------
  scene.add(
    new THREE.HemisphereLight(
      palette.hemiSky,
      palette.hemiGround,
      palette.hemiIntensity,
    ),
  )
  const keyLight = new THREE.DirectionalLight('#ffffff', palette.keyIntensity)
  keyLight.position.set(5, 7, 9)
  scene.add(keyLight)
  const rimLight = new THREE.DirectionalLight(
    palette.rimColor,
    palette.rimIntensity,
  )
  rimLight.position.set(-7, -1.5, 5)
  scene.add(rimLight)

  // --- Textures -----------------------------------------------------------
  const textures: THREE.Texture[] = []
  const registerTexture = (tex: THREE.CanvasTexture) => {
    textures.push(tex)
  }

  const glowTex = createRadialTexture(
    [
      [0, 'rgba(255,255,255,1)'],
      [0.22, 'rgba(255,255,255,0.92)'],
      [0.48, 'rgba(255,255,255,0.35)'],
      [1, 'rgba(255,255,255,0)'],
    ],
    96,
    registerTexture,
  )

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
    const size = 64
    const c = document.createElement('canvas')
    c.width = c.height = size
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
    textures.push(tex)
    return tex
  })()

  // --- Geometry cache -----------------------------------------------------
  const slabKit = createSlabKit()
  const slab = slabKit.slab

  // --- Materials ----------------------------------------------------------
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: palette.glassColor,
    transparent: true,
    opacity: palette.glassOpacity,
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
    emissive: palette.glassEmissive,
    emissiveIntensity: palette.glassEmissiveIntensity,
    depthWrite: false,
  })

  const cardMaterial = new THREE.MeshPhysicalMaterial({
    color: palette.cardColor,
    transparent: true,
    opacity: palette.cardOpacity,
    roughness: 0.32,
    metalness: 0.02,
    clearcoat: 0.6,
    clearcoatRoughness: 0.3,
    emissive: palette.cardEmissive,
    emissiveIntensity: palette.cardEmissiveIntensity,
  })

  const shadowMaterial = new THREE.MeshBasicMaterial({
    color: palette.shadowColor,
    transparent: true,
    opacity: palette.shadowOpacity,
    depthWrite: false,
    toneMapped: false,
  })

  const barMaterial = new THREE.MeshBasicMaterial({
    color: palette.barColor,
    transparent: true,
    opacity: palette.barOpacity,
    toneMapped: false,
  })

  const stripMaterial = new THREE.MeshBasicMaterial({
    color: palette.strip,
    toneMapped: false,
  })

  const liveDotMaterial = new THREE.MeshBasicMaterial({
    color: palette.liveDot,
    toneMapped: false,
  })

  const tagMaterials = palette.tags.map(
    (color) =>
      new THREE.MeshBasicMaterial({
        color,
        toneMapped: false,
      }),
  )

  // --- Bokeh glow blobs ---------------------------------------------------
  const bokehRigs: Array<{
    sprite: THREE.Sprite
    baseSize: number
    phase: number
  }> = []
  BOKEH.forEach((spec, i) => {
    const look = palette.bokeh[spec.index]
    const mat = new THREE.SpriteMaterial({
      map: blobTex,
      color: look.color,
      transparent: true,
      opacity: look.opacity,
      depthWrite: false,
      blending: look.blend,
      toneMapped: false,
    })
    const sprite = new THREE.Sprite(mat)
    sprite.position.set(spec.x, spec.y, spec.z)
    sprite.scale.setScalar(spec.size)
    sprite.renderOrder = -10
    pose.add(sprite)
    bokehRigs.push({
      sprite,
      baseSize: spec.size,
      phase: i * 1.7,
    })
  })

  // --- Kanban columns + cards --------------------------------------------
  const paneGeo = slab(COL_WIDTH, COL_HEIGHT, 0.24, 0.06)
  const paneShadowGeo = slab(COL_WIDTH, COL_HEIGHT, 0.24, 0.02)
  const stripGeo = slab(0.46, 0.1, 0.05, 0.03)
  const dotGeo = slab(0.09, 0.09, 0.045, 0.02)
  const cardGeo = slab(CARD_WIDTH, CARD_HEIGHT, 0.11, 0.05)
  const tagGeo = slab(0.28, 0.09, 0.045, 0.02)
  const barLongGeo = slab(0.64, 0.06, 0.03, 0.02)
  const barShortGeo = slab(0.42, 0.06, 0.03, 0.02)

  interface CardRig {
    group: THREE.Group
    baseY: number
    phase: number
    amp: number
    sway: number
    baseRotZ: number
  }

  interface ColumnRig {
    group: THREE.Group
    baseY: number
    baseRy: number
    baseRz: number
    phase: number
    cards: CardRig[]
  }

  const rng = mulberry32(20261224)
  const columnRigs: ColumnRig[] = []

  COLUMNS.forEach((cfg, ci) => {
    const column = new THREE.Group()
    column.position.set(cfg.x, cfg.y, cfg.z)

    const paneShadow = new THREE.Mesh(paneShadowGeo, shadowMaterial)
    paneShadow.position.set(0.09, -0.12, -0.08)
    paneShadow.renderOrder = -2
    column.add(paneShadow)

    const pane = new THREE.Mesh(paneGeo, glassMaterial)
    pane.renderOrder = -1
    column.add(pane)

    const strip = new THREE.Mesh(stripGeo, stripMaterial)
    strip.position.set(
      -COL_WIDTH / 2 + 0.13 + 0.23,
      COL_HEIGHT / 2 - 0.23,
      0.06,
    )
    column.add(strip)

    const liveDot = new THREE.Mesh(dotGeo, liveDotMaterial)
    liveDot.position.set(COL_WIDTH / 2 - 0.2, COL_HEIGHT / 2 - 0.23, 0.06)
    column.add(liveDot)

    const cards: CardRig[] = []
    const firstY = 0.56
    const pitch = 0.62

    for (let i = 0; i < cfg.cards; i++) {
      const card = new THREE.Group()
      const y = firstY - i * pitch
      card.position.set(0, y, 0.12)

      const bodyShadow = new THREE.Mesh(cardGeo, shadowMaterial)
      bodyShadow.position.set(0.035, -0.055, -0.06)
      bodyShadow.renderOrder = -1
      card.add(bodyShadow)

      const body = new THREE.Mesh(cardGeo, cardMaterial)
      card.add(body)

      const tagMat = tagMaterials[(ci + i * 2) % tagMaterials.length]
      const tag = new THREE.Mesh(tagGeo, tagMat)
      tag.position.set(-CARD_WIDTH / 2 + 0.12 + 0.14, 0.11, 0.055)
      card.add(tag)

      const barLong = new THREE.Mesh(barLongGeo, barMaterial)
      barLong.position.set(-CARD_WIDTH / 2 + 0.12 + 0.32, -0.015, 0.055)
      card.add(barLong)

      const barShort = new THREE.Mesh(barShortGeo, barMaterial)
      barShort.position.set(-CARD_WIDTH / 2 + 0.12 + 0.21, -0.13, 0.055)
      card.add(barShort)

      column.add(card)
      cards.push({
        group: card,
        baseY: y,
        phase: rng() * Math.PI * 2,
        amp: 0.018 + rng() * 0.02,
        sway: 0.008 + rng() * 0.01,
        baseRotZ: (rng() - 0.5) * 0.02,
      })
    }

    pose.add(column)
    columnRigs.push({
      group: column,
      baseY: cfg.y,
      baseRy: cfg.ry,
      baseRz: cfg.rz,
      phase: ci * 1.45,
      cards,
    })
  })

  // --- Flow arcs + travelling particles -----------------------------------
  const curveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.95, 0.02, 0.4),
    new THREE.Vector3(-1.25, 1.18, 1.08),
    new THREE.Vector3(-0.25, 0.92, 1.02),
    new THREE.Vector3(0.06, 0.24, 0.58),
  ])
  const curveB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, 0.48, 0.62),
    new THREE.Vector3(0.95, 1.2, 1.16),
    new THREE.Vector3(1.72, 0.86, 0.86),
    new THREE.Vector3(2.02, 0.12, 0.36),
  ])

  const curveMaterial = new THREE.MeshBasicMaterial({
    color: palette.curve,
    transparent: true,
    opacity: palette.curveOpacity,
    blending: palette.lineBlend,
    depthWrite: false,
    toneMapped: false,
  })

  for (const curve of [curveA, curveB]) {
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 56, 0.016, 6, false),
      curveMaterial,
    )
    tube.renderOrder = 1
    pose.add(tube)
  }

  interface ParticleRig {
    sprite: THREE.Sprite
    material: THREE.SpriteMaterial
    curve: THREE.CatmullRomCurve3
    offset: number
    duration: number
    baseOpacity: number
    baseScale: number
  }

  const particles: ParticleRig[] = []
  const tmpPoint = new THREE.Vector3()

  const addParticle = (
    curve: THREE.CatmullRomCurve3,
    offset: number,
    duration: number,
    baseScale: number,
    baseOpacity: number,
  ) => {
    const material = new THREE.SpriteMaterial({
      map: glowTex,
      color: palette.orbColor,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: palette.orbBlend,
      toneMapped: false,
    })
    const sprite = new THREE.Sprite(material)
    sprite.scale.setScalar(baseScale)
    sprite.renderOrder = 3
    pose.add(sprite)
    particles.push({
      sprite,
      material,
      curve,
      offset,
      duration,
      baseOpacity,
      baseScale,
    })
  }

  const seeds = [0, 0.34, 0.68]
  for (const seed of seeds) {
    // Head + two trailing glints per particle train.
    addParticle(curveA, seed, 4.4, 0.44, 1)
    addParticle(curveA, seed - 0.03, 4.4, 0.24, 0.5)
    addParticle(curveA, seed - 0.06, 4.4, 0.15, 0.3)

    addParticle(curveB, (seed + 0.16) % 1, 4.8, 0.44, 1)
    addParticle(curveB, ((seed + 0.16) % 1) - 0.03, 4.8, 0.24, 0.5)
    addParticle(curveB, ((seed + 0.16) % 1) - 0.06, 4.8, 0.15, 0.3)
  }

  // --- Floating confetti chips -------------------------------------------
  interface ConfettiRig {
    sprite: THREE.Sprite
    material: THREE.SpriteMaterial
    baseX: number
    baseY: number
    phase: number
    driftX: number
    driftY: number
    speed: number
    spin: number
  }

  const confettiRigs: ConfettiRig[] = []
  for (let i = 0; i < 22; i++) {
    const material = new THREE.SpriteMaterial({
      map: chipTex,
      color: palette.confetti[i % palette.confetti.length],
      transparent: true,
      opacity: palette.confettiOpacity,
      depthWrite: false,
      blending: palette.lineBlend,
      toneMapped: false,
    })
    const sprite = new THREE.Sprite(material)
    const baseX = (rng() - 0.5) * 7.4
    const baseY = (rng() - 0.5) * 5.2
    const baseZ = -2.2 + rng() * 3.4
    const baseScale = 0.09 + rng() * 0.13
    sprite.position.set(baseX, baseY, baseZ)
    sprite.scale.setScalar(baseScale)
    sprite.renderOrder = 2
    material.rotation = rng() * Math.PI
    pose.add(sprite)
    confettiRigs.push({
      sprite,
      material,
      baseX,
      baseY,
      phase: rng() * Math.PI * 2,
      driftX: 0.12 + rng() * 0.2,
      driftY: 0.18 + rng() * 0.28,
      speed: 0.35 + rng() * 0.55,
      spin: (rng() - 0.5) * 0.7,
    })
  }

  // --- Layout / resize ----------------------------------------------------
  let baseScale = 1
  let baseLift = 0

  const layout = () => {
    const w = Math.max(1, container.clientWidth)
    const h = Math.max(1, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()

    const halfH =
      Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z
    const halfW = halfH * camera.aspect
    const compact = camera.aspect < 1.1

    baseScale = compact ? 0.56 : Math.min(1.06, Math.max(0.78, halfW / 9))
    const anchorX = compact ? halfW * 0.72 : halfW * 0.52
    baseLift = compact ? 0.25 : 0.5
    root.position.x = anchorX
    root.position.y = baseLift
    root.scale.setScalar(baseScale)

    if (reducedMotion) renderer.render(scene, camera)
  }

  layout()

  // --- Interaction state --------------------------------------------------
  const pointerTarget = { x: 0, y: 0 }
  const pointerCurrent = { x: 0, y: 0 }

  const handlePointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    pointerTarget.x = (event.clientX / window.innerWidth) * 2 - 1
    pointerTarget.y = (event.clientY / window.innerHeight) * 2 - 1
  }

  const handlePointerLeave = () => {
    pointerTarget.x = 0
    pointerTarget.y = 0
  }

  // --- Render loop --------------------------------------------------------
  let rafId = 0
  let disposed = false
  let elapsed = 0
  let appear = 0
  let lastTime = performance.now()
  let inView = true
  let pageVisible = !document.hidden

  const renderFrame = (t: number, intro: number) => {
    const ease = 1 - Math.pow(1 - intro, 3)

    // root idle float + pointer parallax
    root.position.y = baseLift + Math.sin(t * 0.55) * 0.12 - (1 - ease) * 0.45
    root.rotation.y = pointerCurrent.x * 0.14 + Math.sin(t * 0.33) * 0.022
    root.rotation.x = -pointerCurrent.y * 0.1 + Math.sin(t * 0.26) * 0.014
    root.scale.setScalar(baseScale * (0.92 + 0.08 * ease))

    // Columns + inner cards
    columnRigs.forEach((rig, i) => {
      const colEase = THREE.MathUtils.clamp((intro * 1.35 - i * 0.12) / 1, 0, 1)
      const e = 1 - Math.pow(1 - colEase, 3)
      rig.group.position.y =
        rig.baseY + Math.sin(t * 0.85 + rig.phase) * 0.075 - (1 - e) * 0.7
      rig.group.rotation.y = rig.baseRy + Math.sin(t * 0.55 + rig.phase) * 0.03
      rig.group.rotation.z =
        rig.baseRz + Math.sin(t * 0.42 + rig.phase * 0.7) * 0.012
      rig.group.rotation.x = (1 - e) * -0.5
      const s = 0.86 + 0.14 * e
      rig.group.scale.setScalar(s)

      for (const card of rig.cards) {
        card.group.position.y =
          card.baseY + Math.sin(t * 1.1 + card.phase) * card.amp
        card.group.rotation.z =
          card.baseRotZ + Math.sin(t * 0.8 + card.phase) * card.sway
      }
    })

    // Bokeh breathing
    for (const blob of bokehRigs) {
      const s = blob.baseSize * (1 + Math.sin(t * 0.45 + blob.phase) * 0.06)
      blob.sprite.scale.setScalar(s)
    }

    // Flow particles along arcs
    for (const p of particles) {
      const raw = (t / p.duration + p.offset) % 1
      const u = raw < 0 ? raw + 1 : raw
      p.curve.getPointAt(u, tmpPoint)
      p.sprite.position.copy(tmpPoint)
      const fade = Math.sin(Math.PI * u)
      p.material.opacity = p.baseOpacity * fade * (0.55 + 0.45 * fade)
      const pulse = 1 + Math.sin(t * 5 + p.offset * 20) * 0.12
      p.sprite.scale.setScalar(p.baseScale * (0.65 + 0.5 * fade) * pulse)
    }

    // Confetti drift
    for (const c of confettiRigs) {
      c.sprite.position.x = c.baseX + Math.sin(t * c.speed + c.phase) * c.driftX
      c.sprite.position.y =
        c.baseY + Math.cos(t * c.speed * 0.8 + c.phase * 1.3) * c.driftY
      c.material.rotation += c.spin * 0.016
    }
  }

  const tick = (now: number) => {
    if (disposed) return
    rafId = requestAnimationFrame(tick)
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
    lastTime = now
    if (!inView || !pageVisible) return

    elapsed += dt
    appear = Math.min(1, appear + dt / 1.25)

    const k = 1 - Math.exp(-dt * 4.5)
    pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * k
    pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * k

    renderFrame(elapsed, appear)
    renderer.render(scene, camera)
  }

  if (reducedMotion) {
    renderFrame(1.4, 1)
    renderer.render(scene, camera)
  } else {
    renderFrame(0, 0)
    renderer.render(scene, camera)
    rafId = requestAnimationFrame(tick)
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    document.documentElement.addEventListener(
      'pointerleave',
      handlePointerLeave,
    )
  }

  const resizeObserver = new ResizeObserver(layout)
  resizeObserver.observe(container)

  const intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries[0]
    inView = entry ? entry.isIntersecting : true
  })
  intersectionObserver.observe(container)

  const handleVisibility = () => {
    pageVisible = !document.hidden
    lastTime = performance.now()
  }
  document.addEventListener('visibilitychange', handleVisibility)

  // --- Cleanup ------------------------------------------------------------
  return () => {
    disposed = true
    cancelAnimationFrame(rafId)
    resizeObserver.disconnect()
    intersectionObserver.disconnect()
    document.removeEventListener('visibilitychange', handleVisibility)
    window.removeEventListener('pointermove', handlePointerMove)
    document.documentElement.removeEventListener(
      'pointerleave',
      handlePointerLeave,
    )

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
