import * as THREE from 'three'
import type { Theme } from '@/lib/theme'
import type { ThreeSceneHandle } from '../../types'

const MESH_VERTEX = `
uniform float uTime;

varying vec2 vUv;
varying float vWave;

void main() {
  vUv = uv;
  vec3 p = position;
  float wave = sin(p.x * 0.55 + uTime * 0.8) * cos(p.z * 0.45 - uTime * 0.6) * 0.85;
  wave += sin((p.x + p.z) * 0.3 + uTime * 0.5) * 0.45;
  p.y += wave;
  vWave = wave;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`

const MESH_FRAGMENT = `
precision highp float;

uniform vec2 uGrid;
uniform vec3 uColorLow;
uniform vec3 uColorHigh;
uniform float uLineAlpha;

varying vec2 vUv;
varying float vWave;

void main() {
  vec2 coord = vUv * uGrid;
  vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
  float line = 1.0 - min(min(grid.x, grid.y), 1.0);
  float height = smoothstep(-0.95, 0.95, vWave);
  vec3 color = mix(uColorLow, uColorHigh, height);
  float edge =
    smoothstep(0.0, 0.16, vUv.x) *
    smoothstep(1.0, 0.84, vUv.x) *
    smoothstep(0.0, 0.2, vUv.y) *
    smoothstep(1.0, 0.72, vUv.y);
  float alpha = (line * 0.78 + height * 0.045) * uLineAlpha * edge;
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(color, alpha);
}
`

/**
 * A translucent wave grid rendered as a single displaced plane. The canvas is
 * transparent so the CSS fallback gradient remains the backdrop.
 */
export function createScene(theme: Theme): ThreeSceneHandle {
  const dark = theme === 'dark'
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100)
  camera.position.set(0, 4.4, 7.8)
  camera.lookAt(0, -1.4, -0.5)
  const geometry = new THREE.PlaneGeometry(30, 24, 110, 90)
  geometry.rotateX(-Math.PI / 2)
  const uniforms = {
    uTime: { value: 0 },
    uGrid: { value: new THREE.Vector2(92, 74) },
    uColorLow: { value: new THREE.Color(dark ? '#164a86' : '#2a7fd4') },
    uColorHigh: { value: new THREE.Color(dark ? '#4fd8ff' : '#0b5fbe') },
    uLineAlpha: { value: dark ? 0.9 : 0.62 },
  }
  const material = new THREE.ShaderMaterial({
    vertexShader: MESH_VERTEX,
    fragmentShader: MESH_FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.y = -1.2
  scene.add(mesh)

  return {
    scene,
    camera,
    update(time, pointer) {
      uniforms.uTime.value = time
      camera.position.x = pointer.x * 1.1
      camera.position.y = 4.4 - pointer.y * 0.45
      camera.lookAt(0, -1.4, -0.5)
    },
    resize(width, height) {
      camera.aspect = width / Math.max(height, 1)
      camera.updateProjectionMatrix()
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
