import * as THREE from 'three'
import type { Theme } from '@/lib/theme'
import type { ThreeSceneHandle } from '../../types'

const AURORA_VERTEX = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const AURORA_FRAGMENT = `
precision highp float;

uniform float uTime;
uniform float uDark;
uniform vec2 uPointer;
uniform vec2 uResolution;

varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * noise(p);
    p = p * 2.02 + vec2(13.1, 7.7);
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 drift = uPointer * 0.22;
  float t = uTime * 0.055;

  float w1 = fbm(p * 1.25 + vec2(t, -t * 0.6) + drift);
  float w2 = fbm(p * 1.7 + vec2(-t * 0.7, t * 1.1) + 4.2 + drift * 0.6);
  float flow = w1 * 0.65 + w2 * 0.35;

  float path1 = 0.50 + 0.18 * sin(uv.x * 3.4 + t * 3.2 + w1 * 2.4);
  float path2 = 0.34 + 0.14 * sin(uv.x * 2.2 - t * 2.4 + w2 * 2.6);
  float path3 = 0.70 + 0.10 * sin(uv.x * 4.4 + t * 2.0 + w1 * 3.0);

  float band1 = exp(-pow((uv.y - path1) * 5.4, 2.0));
  float band2 = exp(-pow((uv.y - path2) * 7.5, 2.0));
  float band3 = exp(-pow((uv.y - path3) * 9.5, 2.0));

  vec3 blue = mix(vec3(0.22, 0.63, 1.0), vec3(0.16, 0.52, 1.0), uDark);
  vec3 cyan = mix(vec3(0.22, 0.83, 0.98), vec3(0.18, 0.88, 1.0), uDark);
  vec3 violet = mix(vec3(0.55, 0.45, 0.98), vec3(0.55, 0.41, 1.0), uDark);
  vec3 pink = vec3(0.95, 0.52, 0.82);

  vec3 lightBg = mix(vec3(0.94, 0.975, 1.0), vec3(0.87, 0.945, 1.0), uv.y);
  vec3 darkBg = mix(vec3(0.028, 0.047, 0.11), vec3(0.02, 0.035, 0.085), uv.y);
  vec3 color = mix(lightBg, darkBg, uDark);

  float glow = 0.55 + 0.45 * smoothstep(0.25, 0.8, flow);
  vec3 tint = mix(blue, cyan, smoothstep(0.25, 0.8, uv.x + (w1 - 0.5) * 0.4));
  tint = mix(tint, violet, smoothstep(0.55, 0.95, uv.x + (w2 - 0.5) * 0.3));

  float intensity = mix(0.72, 0.92, uDark);
  color = mix(color, tint, clamp(band1 * glow * intensity, 0.0, 1.0));
  color = mix(
    color,
    mix(cyan, pink, smoothstep(0.25, 0.95, uv.x)),
    clamp(band2 * (0.35 + 0.3 * flow) * intensity, 0.0, 1.0) * 0.8
  );
  color = mix(
    color,
    violet,
    clamp(band3 * (0.25 + 0.35 * w2) * intensity, 0.0, 1.0) * 0.65
  );

  float bloom = band1 * (0.25 + 0.35 * flow) * intensity;
  color += tint * bloom * 0.25;

  float vignette = smoothstep(1.05, 0.25, length((uv - 0.5) * vec2(0.95, 1.15)));
  color *= mix(0.86, 1.0, vignette);
  color += vec3(0.02, 0.06, 0.12) * uDark * (1.0 - vignette);

  gl_FragColor = vec4(color, 1.0);
}
`

/**
 * Full-screen animated aurora shader. Cheap to render compared to a full 3D
 * scene, but it calculates per-pixel noise so it benefits from the shared
 * pixel-ratio cap and pause-on-hidden behaviour in the mount helper.
 */
export function createScene(theme: Theme): ThreeSceneHandle {
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const geometry = new THREE.PlaneGeometry(2, 2)
  const uniforms = {
    uTime: { value: 0 },
    uDark: { value: theme === 'dark' ? 1 : 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uResolution: { value: new THREE.Vector2(1, 1) },
  }
  const material = new THREE.ShaderMaterial({
    vertexShader: AURORA_VERTEX,
    fragmentShader: AURORA_FRAGMENT,
    uniforms,
    depthTest: false,
    depthWrite: false,
  })
  scene.add(new THREE.Mesh(geometry, material))

  return {
    scene,
    camera,
    update(time, pointer) {
      uniforms.uTime.value = time
      uniforms.uPointer.value.set(pointer.x, pointer.y)
    },
    resize(width, height) {
      uniforms.uResolution.value.set(width, height)
      camera.updateProjectionMatrix()
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
