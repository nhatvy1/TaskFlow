import * as THREE from 'three'

/** Small deterministic PRNG so 3D layouts stay stable between renders. */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Rounded rectangle as a THREE.Shape (centered on origin). */
export function roundedRectShape(w: number, h: number, r: number) {
  const shape = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  shape.moveTo(x + r, y)
  shape.lineTo(x + w - r, y)
  shape.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  shape.lineTo(x + w, y + h - r)
  shape.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  shape.lineTo(x + r, y + h)
  shape.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(x, y + r)
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  shape.closePath()
  return shape
}

/** Rounded rectangle path on a 2D canvas context. */
export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export type RadialStop = [offset: number, color: string]

/** Radial gradient sprite texture drawn on a canvas. */
export function createRadialTexture(
  stops: RadialStop[],
  size: number,
  register: (tex: THREE.CanvasTexture) => void,
): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  )
  for (const [offset, color] of stops) g.addColorStop(offset, color)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  register(tex)
  return tex
}

export interface SlabKit {
  slab: (
    w: number,
    h: number,
    r: number,
    depth: number,
    bevel?: number,
  ) => THREE.ExtrudeGeometry
  dispose: () => void
}

/** Cached extruded rounded-rectangle ("frosted glass slab") geometry. */
export function createSlabKit(): SlabKit {
  const cache = new Map<string, THREE.ExtrudeGeometry>()
  return {
    slab(w, h, r, depth, bevel = 0.014) {
      const key = `${w}:${h}:${r}:${depth}:${bevel}`
      const cached = cache.get(key)
      if (cached) return cached
      const geometry = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
        depth,
        bevelEnabled: true,
        bevelThickness: depth * 0.3,
        bevelSize: bevel,
        bevelSegments: 2,
        curveSegments: 6,
      })
      geometry.translate(0, 0, -depth / 2)
      cache.set(key, geometry)
      return geometry
    },
    dispose() {
      cache.forEach((g) => g.dispose())
      cache.clear()
    },
  }
}
