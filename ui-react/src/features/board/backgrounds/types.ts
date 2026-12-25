import type { Scene, Camera } from 'three'
import type { Theme } from '@/lib/theme'

export interface TaskFlowBackgroundPreset {
  id: string
  name: string
  description: string
  url: string
}

export interface TaskFlowThreeBackground {
  id: string
  name: string
  description: string
  /** CSS background used for the preview card in the background picker. */
  preview: string
}

export type BoardBackgroundValue =
  | { kind: 'default' }
  | { kind: 'preset'; id: string }
  | { kind: 'three'; id: string }
  | { kind: 'custom'; dataUrl: string; name: string }

export interface PointerPosition {
  x: number
  y: number
}

/**
 * Contract implemented by every Three.js background scene.
 *
 * The shared mount helper owns the renderer, animation loop, resize observer,
 * pointer tracking, visibility pausing and GPU cleanup. A scene only owns its
 * own scene graph, camera and materials.
 */
export interface ThreeSceneHandle {
  scene: Scene
  camera: Camera
  update: (time: number, pointer: PointerPosition) => void
  resize: (width: number, height: number) => void
  dispose: () => void
}

export type ThreeSceneFactory = (theme: Theme) => ThreeSceneHandle
