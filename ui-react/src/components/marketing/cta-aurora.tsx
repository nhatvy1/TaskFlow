import { useEffect, useRef } from 'react'

const VERTEX_SHADER = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uResolution;
uniform float uTime;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  mat2 rot = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p = rot * p;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = uTime;

  // Two layers of drifting domain-warped noise -> soft silk folds.
  vec2 q = vec2(
    fbm(p * 1.45 + vec2(0.0, t * 0.12)),
    fbm(p * 1.45 + vec2(4.2 - t * 0.09, 1.7))
  );
  float n = fbm(p * 1.9 + q * 2.7 + vec2(t * 0.07, -t * 0.05));
  float n2 = fbm(p * 2.6 - q * 1.9 + vec2(7.0, t * 0.06));

  float folds = abs(sin((p.y * 2.2 + n * 3.4 + t * 0.16) * 3.14159));
  float sheen = pow(1.0 - folds, 5.0) * smoothstep(0.25, 0.85, n2);

  vec3 deep = vec3(0.0, 0.19, 0.72);
  vec3 blue = vec3(0.0, 0.51, 1.0);
  vec3 cyan = vec3(0.1, 0.78, 1.0);
  vec3 violet = vec3(0.42, 0.34, 1.0);
  vec3 pearl = vec3(0.82, 0.95, 1.0);

  vec3 col = mix(deep, blue, smoothstep(0.2, 0.65, n));
  col = mix(col, cyan, smoothstep(0.45, 0.9, n2) * 0.85);
  col = mix(col, violet, smoothstep(0.5, 0.95, q.x) * 0.55);
  col = mix(col, pearl, sheen * 0.52);
  col += pearl * pow(noise(p * 5.0 + q * 2.0 + t * 0.25), 9.0) * 0.22;

  gl_FragColor = vec4(col, 0.92);
}
`

/**
 * Slow fluid "silk" aurora shader rendered with a tiny raw WebGL program
 * (no Three.js needed). Mounted as a background layer inside the CTA card.
 */
export function CtaAurora({ className = '' }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    // A fresh canvas per mount keeps WebGL safe under React StrictMode
    // double-mounting (a lost context cannot be revived on the same canvas).
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    canvas.className = 'block h-full w-full'
    host.appendChild(canvas)

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      powerPreference: 'low-power',
    })
    if (!gl) {
      canvas.remove()
      return
    }

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader)
        return null
      }
      return shader
    }

    const vertexShader = compile(gl.VERTEX_SHADER, VERTEX_SHADER)
    const fragmentShader = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vertexShader || !fragmentShader) {
      canvas.remove()
      return
    }

    const program = gl.createProgram()
    if (!program) {
      canvas.remove()
      return
    }
    gl.attachShader(program, vertexShader)
    gl.attachShader(program, fragmentShader)
    gl.linkProgram(program)
    gl.deleteShader(vertexShader)
    gl.deleteShader(fragmentShader)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program)
      canvas.remove()
      return
    }

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    )
    const positionLoc = gl.getAttribLocation(program, 'aPosition')
    gl.useProgram(program)
    gl.enableVertexAttribArray(positionLoc)
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0)

    const resolutionLoc = gl.getUniformLocation(program, 'uResolution')
    const timeLoc = gl.getUniformLocation(program, 'uTime')

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    let raf = 0
    let disposed = false
    let inView = true
    let pageVisible = !document.hidden
    let elapsed = 2.5
    let last = performance.now()

    const draw = (dt: number) => {
      if (dt > 0) elapsed += dt
      gl.useProgram(program)
      gl.uniform1f(timeLoc, elapsed)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const resize = () => {
      const w = Math.max(1, host.clientWidth)
      const h = Math.max(1, host.clientHeight)
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const pw = Math.max(1, Math.round(w * dpr))
      const ph = Math.max(1, Math.round(h * dpr))
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(resolutionLoc, canvas.width, canvas.height)
      draw(0)
    }

    const tick = (now: number) => {
      if (disposed) return
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!inView || !pageVisible) return
      draw(dt)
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
      document.addEventListener('visibilitychange', handleVisibility)
      raf = requestAnimationFrame(tick)
    }

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    }
  }, [])

  return (
    <div
      ref={hostRef}
      aria-hidden='true'
      className={`pointer-events-none absolute inset-0 ${className}`}
    />
  )
}
