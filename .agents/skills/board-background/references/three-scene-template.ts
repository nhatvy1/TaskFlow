import * as THREE from 'three'
import type { Theme } from '@/lib/theme'
import type { ThreeSceneHandle } from '../../types'

/**
 * Copy file này thành:
 *   ui-react/src/features/board/backgrounds/three/<slug>/scene.ts
 * rồi thay phần shader/scene bằng thiết kế của bạn.
 *
 * Không tạo WebGLRenderer/canvas/RAF/ResizeObserver ở đây — mount.ts lo hết.
 * Chỉ trả về scene + camera + update/resize/dispose.
 *
 * Muốn dùng scene 3D thay vì full-screen shader: tạo PerspectiveCamera,
 * thêm mesh/light vào scene, cập nhật rotation trong update(), và dispose
 * geometry/material trong dispose(). Không cần đổi mount.ts.
 */
export function createScene(theme: Theme): ThreeSceneHandle {
  const dark = theme === 'dark'

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const geometry = new THREE.PlaneGeometry(2, 2)

  // Palette theo theme — nên có nhánh light/dark rõ ràng.
  const palette = dark
    ? { base: '#060a18', colorA: '#3b9eff', colorB: '#8b7cff' }
    : { base: '#eef6ff', colorA: '#0083ff', colorB: '#7c6cff' }

  const uniforms = {
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uColorA: { value: new THREE.Color(palette.colorA) },
    uColorB: { value: new THREE.Color(palette.colorB) },
    uDark: { value: dark ? 1 : 0 },
  }

  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform float uDark;
      uniform vec2 uPointer;
      uniform vec2 uResolution;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      void main() {
        vec2 uv = vUv;
        vec2 p = (uv - 0.5) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
        float dist = length(p + uPointer * 0.06);
        float glow = 0.55 + 0.45 * sin(dist * 6.0 - uTime * 0.8);
        vec3 base = mix(vec3(0.94, 0.97, 1.0), vec3(0.03, 0.05, 0.11), uDark);
        vec3 color = mix(base, mix(uColorA, uColorB, uv.x), glow * 0.4);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  })

  const mesh = new THREE.Mesh(geometry, material)
  scene.add(mesh)

  let disposed = false

  return {
    scene,
    camera,
    update(time, pointer) {
      if (disposed) return
      uniforms.uTime.value = time
      uniforms.uPointer.value.set(pointer.x, pointer.y)
      // Tránh tạo object/array/vector mới ở đây để không sinh rác mỗi frame.
    },
    resize(width, height) {
      uniforms.uResolution.value.set(width, height)
    },
    dispose() {
      disposed = true
      geometry.dispose()
      material.dispose()
      // Dispose thêm mọi geometry/material/texture khác bạn đã tạo.
    },
  }
}
