import * as THREE from 'three'
import type { Theme } from '@/lib/theme'
import {
  createRadialTexture,
  createSlabKit,
  roundedRectPath,
} from './three-kit'

export interface PipelineSceneHandle {
  setProgress: (progress: number) => void
  dispose: () => void
}

interface PipelinePalette {
  glassColor: string
  glassOpacity: number
  glassEmissive: string
  activeEmissive: string
  cardColor: string
  cardOpacity: number
  cardEmissive: string
  cardEmissiveIntensity: number
  shadowColor: string
  shadowOpacity: number
  barColor: string
  tagColors: string[]
  accent: string
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  keyIntensity: number
  rimColor: string
  rimIntensity: number
  exposure: number
  labelBg: string
  labelStroke: string
  labelText: string
}

const LIGHT: PipelinePalette = {
  glassColor: '#eaf3ff',
  glassOpacity: 0.52,
  glassEmissive: '#ffffff',
  activeEmissive: '#2f8cff',
  cardColor: '#ffffff',
  cardOpacity: 0.97,
  cardEmissive: '#ffffff',
  cardEmissiveIntensity: 0.06,
  shadowColor: '#6b9dd6',
  shadowOpacity: 0.24,
  barColor: '#c3d3e8',
  tagColors: ['#0083ff', '#ffb020', '#ff7a90'],
  accent: '#0083ff',
  hemiSky: '#ffffff',
  hemiGround: '#dbe9ff',
  hemiIntensity: 2.1,
  keyIntensity: 2.9,
  rimColor: '#9ad0ff',
  rimIntensity: 1.5,
  exposure: 1,
  labelBg: 'rgba(255, 255, 255, 0.94)',
  labelStroke: 'rgba(196, 212, 233, 0.95)',
  labelText: '#0a0a0a',
}

const DARK: PipelinePalette = {
  glassColor: '#16233a',
  glassOpacity: 0.56,
  glassEmissive: '#0b1a31',
  activeEmissive: '#2f8cff',
  cardColor: '#22314b',
  cardOpacity: 0.95,
  cardEmissive: '#10223f',
  cardEmissiveIntensity: 0.55,
  shadowColor: '#000000',
  shadowOpacity: 0.4,
  barColor: '#5b6f90',
  tagColors: ['#3b9eff', '#ffc14d', '#ff8fa3'],
  accent: '#3b9eff',
  hemiSky: '#b9d8ff',
  hemiGround: '#0b1020',
  hemiIntensity: 1.5,
  keyIntensity: 2.4,
  rimColor: '#7cc4ff',
  rimIntensity: 2,
  exposure: 1.05,
  labelBg: 'rgba(20, 30, 50, 0.94)',
  labelStroke: 'rgba(86, 120, 172, 0.7)',
  labelText: '#eef4ff',
}

const COL_X = [-2.75, 0, 2.75]
const COL_W = 1.74
const COL_H = 2.9
const CARD_W = 1.4
const CARD_H = 0.52
const SLOT_Y = [0.52, -0.1, -0.72]
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smoothstep = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}

function makeLabelTexture(
  text: string,
  dotColor: string,
  palette: PipelinePalette,
  register: (tex: THREE.CanvasTexture) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 160
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')

  roundedRectPath(ctx, 8, 22, 496, 116, 58)
  ctx.fillStyle = palette.labelBg
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = palette.labelStroke
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(70, 80, 15, 0, Math.PI * 2)
  ctx.fillStyle = dotColor
  ctx.fill()

  ctx.font =
    '600 60px "Inter Variable", Inter, ui-sans-serif, system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = palette.labelText
  ctx.fillText(text, 108, 84)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.minFilter = THREE.LinearFilter
  register(tex)
  return tex
}

export function mountPipelineScene(
  container: HTMLElement,
  {
    theme,
    columnTitles,
  }: { theme: Theme; columnTitles: [string, string, string] },
): PipelineSceneHandle {
  const palette = theme === 'dark' ? DARK : LIGHT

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
  pose.rotation.set(-0.07, 0.06, -0.015)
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

  // --- Textures / geometry -------------------------------------------------
  const textures: THREE.Texture[] = []
  const registerTexture = (tex: THREE.CanvasTexture) => {
    textures.push(tex)
  }

  const glowTex = createRadialTexture(
    [
      [0, 'rgba(255,255,255,1)'],
      [0.25, 'rgba(255,255,255,0.85)'],
      [0.55, 'rgba(255,255,255,0.28)'],
      [1, 'rgba(255,255,255,0)'],
    ],
    96,
    registerTexture,
  )

  const blobTex = createRadialTexture(
    [
      [0, 'rgba(255,255,255,0.7)'],
      [0.5, 'rgba(255,255,255,0.22)'],
      [1, 'rgba(255,255,255,0)'],
    ],
    128,
    registerTexture,
  )

  const slabKit = createSlabKit()
  const slab = slabKit.slab

  // --- Soft background wash ------------------------------------------------
  const wash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: blobTex,
      color: theme === 'dark' ? '#1e5fd0' : '#8cc8ff',
      transparent: true,
      opacity: theme === 'dark' ? 0.5 : 0.42,
      depthWrite: false,
      blending:
        theme === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: false,
    }),
  )
  wash.position.set(0, 0.2, -2.8)
  wash.scale.setScalar(11)
  wash.renderOrder = -10
  pose.add(wash)

  // --- Column glass panes ---------------------------------------------------
  const paneGeo = slab(COL_W, COL_H, 0.26, 0.07)
  const paneShadowGeo = slab(COL_W, COL_H, 0.26, 0.02)
  const paneShadowMat = new THREE.MeshBasicMaterial({
    color: palette.shadowColor,
    transparent: true,
    opacity: palette.shadowOpacity,
    depthWrite: false,
    toneMapped: false,
  })

  const baseGlassColor = new THREE.Color(palette.glassColor)
  const baseEmissive = new THREE.Color(palette.glassEmissive)
  const activeEmissive = new THREE.Color(palette.activeEmissive)
  const mixedEmissive = new THREE.Color()

  const panes = COL_X.map((x, index) => {
    const material = new THREE.MeshPhysicalMaterial({
      color: palette.glassColor,
      transparent: true,
      opacity: palette.glassOpacity,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.16,
      emissive: palette.glassEmissive,
      emissiveIntensity: 0.14,
      depthWrite: false,
    })

    const shade = new THREE.Mesh(paneShadowGeo, paneShadowMat)
    shade.position.set(x + 0.09, -0.12, -0.08)
    shade.renderOrder = -2
    pose.add(shade)

    const pane = new THREE.Mesh(paneGeo, material)
    pane.position.set(x, 0, 0)
    pane.renderOrder = -1
    pose.add(pane)

    const label = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeLabelTexture(
          columnTitles[index],
          palette.tagColors[index],
          palette,
          registerTexture,
        ),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    label.position.set(x, COL_H / 2 + 0.56, 0.05)
    label.scale.set(1.7, 0.531, 1)
    label.renderOrder = 2
    pose.add(label)

    return { material, label, x }
  })

  // --- Sliding column spotlight -------------------------------------------
  const spotlight = new THREE.Mesh(
    slab(1.12, 0.08, 0.04, 0.04),
    new THREE.MeshBasicMaterial({ color: palette.accent, toneMapped: false }),
  )
  spotlight.position.set(COL_X[0], COL_H / 2 + 0.3, 0.12)
  pose.add(spotlight)

  const spotlightGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: palette.accent,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending:
        theme === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: false,
    }),
  )
  spotlightGlow.position.set(COL_X[0], COL_H / 2 + 0.3, 0.05)
  spotlightGlow.scale.set(2.4, 0.9, 1)
  spotlightGlow.renderOrder = 1
  pose.add(spotlightGlow)

  // --- Task cards -----------------------------------------------------------
  const cardGeo = slab(CARD_W, CARD_H, 0.12, 0.05)
  const tagGeo = slab(0.3, 0.1, 0.05, 0.02)
  const barLongGeo = slab(0.78, 0.065, 0.032, 0.02)
  const barShortGeo = slab(0.54, 0.065, 0.032, 0.02)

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

  const barMaterial = new THREE.MeshBasicMaterial({
    color: palette.barColor,
    transparent: true,
    opacity: 0.9,
    toneMapped: false,
  })

  const cards = palette.tagColors.map((tagColor, index) => {
    const group = new THREE.Group()

    const body = new THREE.Mesh(cardGeo, cardMaterial)
    group.add(body)

    const tag = new THREE.Mesh(
      tagGeo,
      new THREE.MeshBasicMaterial({ color: tagColor, toneMapped: false }),
    )
    tag.position.set(-CARD_W / 2 + 0.14 + 0.15, 0.12, 0.055)
    group.add(tag)

    const barLong = new THREE.Mesh(barLongGeo, barMaterial)
    barLong.position.set(-CARD_W / 2 + 0.14 + 0.39, 0, 0.055)
    group.add(barLong)

    const barShort = new THREE.Mesh(barShortGeo, barMaterial)
    barShort.position.set(-CARD_W / 2 + 0.14 + 0.27, -0.14, 0.055)
    group.add(barShort)

    pose.add(group)

    // Glow trail that only shows while the card is flying.
    const trailMaterial = new THREE.SpriteMaterial({
      map: glowTex,
      color: tagColor,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending:
        theme === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: false,
    })
    const trail = new THREE.Sprite(trailMaterial)
    trail.scale.setScalar(0.9)
    trail.renderOrder = 4
    pose.add(trail)

    return {
      group,
      trail,
      trailMaterial,
      tagColor,
      index,
      // Scroll windows (fractions of total progress) for each hop.
      hop1Start: 0.07 + index * 0.04,
      hop1End: 0.38 + index * 0.04,
      hop2Start: 0.54 + index * 0.04,
      hop2End: 0.87 + index * 0.04,
    }
  })

  const cardPos = new THREE.Vector3()
  const hop = (
    fromCol: number,
    toCol: number,
    slot: number,
    rawT: number,
    out: THREE.Vector3,
  ) => {
    const t = smoothstep(rawT)
    const x0 = COL_X[fromCol]
    const x1 = COL_X[toCol]
    const y = SLOT_Y[slot]
    const z = 0.14
    const mx = (x0 + x1) / 2
    const my = y + 1.05
    const mz = 1.6
    const inv = 1 - t
    out.set(
      inv * inv * x0 + 2 * inv * t * mx + t * t * x1,
      inv * inv * y + 2 * inv * t * my + t * t * y,
      inv * inv * z + 2 * inv * t * mz + t * t * z,
    )
    return t
  }

  // --- Layout state ---------------------------------------------------------
  let baseScale = 0.8
  let baseX = 0
  let baseY = 0
  let panX = 0.9
  let compact = false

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
    compact = camera.aspect < 1.1

    if (compact) {
      baseScale = Math.min(0.55, (halfW * 1.9) / 8.4)
      baseX = 0
      baseY = 1.85
      panX = 0.35
    } else {
      baseScale = Math.min(0.95, Math.max(0.6, halfW / 8.6))
      baseX = halfW * 0.45
      baseY = 0.05
      panX = 1.1
    }

    // Keep the column labels legible on narrow canvases.
    for (const pane of panes) {
      pane.label.scale.set(compact ? 2.3 : 1.7, compact ? 0.719 : 0.531, 1)
    }

    root.scale.setScalar(baseScale)
  }

  // --- Progress application -------------------------------------------------
  const applyProgress = (p: number) => {
    root.position.x = baseX + (p - 0.5) * panX
    root.position.y = baseY
    root.rotation.y = (p - 0.5) * 0.18
    root.rotation.x = (0.5 - p) * 0.05

    // Highlight the column closest to the continuous scroll index.
    const idx = p * 2
    panes.forEach((pane, c) => {
      const weight = Math.pow(Math.max(0, 1 - Math.abs(idx - c) * 1.45), 1.4)
      pane.material.opacity = palette.glassOpacity + weight * 0.12
      pane.material.emissive.copy(
        mixedEmissive.copy(baseEmissive).lerp(activeEmissive, weight * 0.8),
      )
      pane.material.emissiveIntensity = 0.14 + weight * 0.4
      pane.material.color
        .copy(baseGlassColor)
        .lerp(activeEmissive, weight * 0.06)
    })

    // Slide the accent pill + glow to the active column.
    const clampedIdx = Math.min(2, Math.max(0, idx))
    const from = Math.floor(clampedIdx)
    const to = Math.min(2, from + 1)
    const mix = clampedIdx - from
    const spotX = COL_X[from] + (COL_X[to] - COL_X[from]) * mix
    spotlight.position.x = spotX
    spotlightGlow.position.x = spotX

    // Cards: rest in a column or fly along an arc between columns.
    for (const card of cards) {
      const slot = card.index
      let x = COL_X[0]
      let y = SLOT_Y[slot]
      let z = 0.14
      let flight = 0
      let rotZ = 0
      let rotY = 0

      if (p <= card.hop1Start) {
        // resting in Backlog
      } else if (p < card.hop1End) {
        const rawT = (p - card.hop1Start) / (card.hop1End - card.hop1Start)
        const t = hop(0, 1, slot, rawT, cardPos)
        x = cardPos.x
        y = cardPos.y
        z = cardPos.z
        flight = Math.sin(Math.PI * t)
        rotZ = flight * 0.16
        rotY = -flight * 0.24
      } else if (p <= card.hop2Start) {
        x = COL_X[1]
      } else if (p < card.hop2End) {
        const rawT = (p - card.hop2Start) / (card.hop2End - card.hop2Start)
        const t = hop(1, 2, slot, rawT, cardPos)
        x = cardPos.x
        y = cardPos.y
        z = cardPos.z
        flight = Math.sin(Math.PI * t)
        rotZ = flight * 0.16
        rotY = -flight * 0.24
      } else {
        x = COL_X[2]
      }

      card.group.position.set(x, y, z)
      card.group.rotation.set(0, rotY, rotZ)
      const s = 1 + flight * 0.08
      card.group.scale.setScalar(s)

      card.trail.position.set(x, y, z - 0.05)
      card.trailMaterial.opacity = flight * 0.9
      card.trail.scale.setScalar(0.7 + flight * 0.5)
    }
  }

  // --- Render scheduling ----------------------------------------------------
  let currentProgress = 0
  let raf = 0
  let disposed = false
  let inView = true

  const renderNow = () => {
    raf = 0
    if (disposed || !inView) return
    applyProgress(currentProgress)
    renderer.render(scene, camera)
  }

  const schedule = () => {
    if (!raf && !disposed && inView) raf = requestAnimationFrame(renderNow)
  }

  layout()
  renderNow()

  const resizeObserver = new ResizeObserver(() => {
    layout()
    if (inView) renderNow()
  })
  resizeObserver.observe(container)

  const intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries[0]
    inView = entry ? entry.isIntersecting : true
    if (inView) schedule()
  })
  intersectionObserver.observe(container)

  return {
    setProgress(progress: number) {
      const clamped = clamp01(progress)
      if (Math.abs(clamped - currentProgress) < 0.0004) return
      currentProgress = clamped
      schedule()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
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
    },
  }
}
