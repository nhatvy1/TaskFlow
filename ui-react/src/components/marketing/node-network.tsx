import { useEffect, useRef } from 'react'

interface NetworkNode {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
  decay: number
  born: boolean
}

const LINK_DIST = 108
const POINTER_DIST = 152
const MAX_BORN = 12

/**
 * Lightweight 2D canvas constellation: drifting nodes linked by faint lines.
 * Moving the pointer over the parent host lights up nearby nodes, draws
 * connections to the cursor and spawns short-lived pulses.
 */
export function NodeNetwork({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const host = canvas.parentElement ?? canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    let w = 1
    let h = 1
    let nodes: NetworkNode[] = []
    let raf = 0
    let disposed = false
    let inView = true
    let pageVisible = !document.hidden
    let last = performance.now()
    const pointer = { x: 0, y: 0, active: false, lastSpawn: 0 }

    const seedNodes = () => {
      const count = Math.max(14, Math.min(44, Math.round((w * h) / 15000)))
      nodes = []
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 4 + Math.random() * 10
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.1 + Math.random() * 1.5,
          life: 1,
          decay: 0,
          born: false,
        })
      }
    }

    const spawn = (x: number, y: number) => {
      if (nodes.reduce((sum, n) => sum + (n.born ? 1 : 0), 0) >= MAX_BORN)
        return
      const angle = Math.random() * Math.PI * 2
      nodes.push({
        x,
        y,
        vx: Math.cos(angle) * 16,
        vy: Math.sin(angle) * 16 - 4,
        r: 2.3,
        life: 1,
        decay: 0.55,
        born: true,
      })
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)

      // Edges between close nodes
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        const aLife = Math.min(1, a.life)
        if (aLife <= 0) continue
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]
          const bLife = Math.min(1, b.life)
          if (bLife <= 0) continue
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 > LINK_DIST * LINK_DIST) continue
          const d = Math.sqrt(d2)
          let alpha = (1 - d / LINK_DIST) * 0.26 * aLife * bLife
          if (pointer.active) {
            const da = Math.hypot(a.x - pointer.x, a.y - pointer.y)
            const db = Math.hypot(b.x - pointer.x, b.y - pointer.y)
            if (da < POINTER_DIST && db < POINTER_DIST) {
              alpha = Math.min(0.62, alpha * 2.5)
            }
          }
          if (alpha < 0.008) continue
          ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(3)})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }

      // Links from the cursor to lit nodes
      if (pointer.active) {
        for (const n of nodes) {
          if (n.life <= 0) continue
          const d = Math.hypot(n.x - pointer.x, n.y - pointer.y)
          if (d > POINTER_DIST) continue
          const alpha = (1 - d / POINTER_DIST) * 0.52
          ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(3)})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(pointer.x, pointer.y)
          ctx.lineTo(n.x, n.y)
          ctx.stroke()
        }
      }

      // Dots
      for (const n of nodes) {
        const life = Math.min(1, n.life)
        if (life <= 0) continue
        let boost = 0
        if (pointer.active) {
          const d = Math.hypot(n.x - pointer.x, n.y - pointer.y)
          if (d < POINTER_DIST) boost = 1 - d / POINTER_DIST
        }
        const radius = n.r * (1 + boost * 1.6)
        if (boost > 0.05 || n.born) {
          const halo = Math.max(boost, n.born ? 0.5 : 0) * life
          ctx.fillStyle = `rgba(150,215,255,${(0.2 * halo).toFixed(3)})`
          ctx.beginPath()
          ctx.arc(n.x, n.y, radius * 3.4, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = `rgba(255,255,255,${((0.48 + boost * 0.52) * life).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(n.x, n.y, radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const step = (dt: number) => {
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i]
        n.x += n.vx * dt
        n.y += n.vy * dt
        if (n.x < -24) n.x = w + 24
        if (n.x > w + 24) n.x = -24
        if (n.y < -24) n.y = h + 24
        if (n.y > h + 24) n.y = -24
        if (n.decay > 0) {
          n.life -= n.decay * dt
          n.vx *= 1 - Math.min(1, dt * 1.2)
          n.vy *= 1 - Math.min(1, dt * 1.2)
          if (n.life <= 0) nodes.splice(i, 1)
        }
      }
    }

    const resize = () => {
      w = Math.max(1, host.clientWidth)
      h = Math.max(1, host.clientHeight)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seedNodes()
      draw()
      last = performance.now()
    }

    const onPointerMove = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.active = true
      const now = performance.now()
      if (now - pointer.lastSpawn > 110) {
        pointer.lastSpawn = now
        spawn(pointer.x, pointer.y)
      }
    }

    const onPointerLeave = () => {
      pointer.active = false
    }

    const tick = (now: number) => {
      if (disposed) return
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!inView || !pageVisible) return
      step(dt)
      draw()
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
    resize()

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
      host.addEventListener('pointermove', onPointerMove, { passive: true })
      host.addEventListener('pointerleave', onPointerLeave)
      document.addEventListener('visibilitychange', handleVisibility)
      raf = requestAnimationFrame(tick)
    }

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden='true'
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  )
}
