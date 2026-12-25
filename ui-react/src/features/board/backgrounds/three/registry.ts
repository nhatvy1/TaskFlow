import type { TaskFlowThreeBackground, ThreeSceneFactory } from '../types'

/**
 * Every folder in `./` with a `meta.ts` + `scene.ts` is discovered automatically.
 * `meta.ts` is imported eagerly (tiny metadata + preview CSS) while `scene.ts`
 * is lazy-loaded only when the user picks that background.
 */
const metaModules = import.meta.glob<{ default: TaskFlowThreeBackground }>(
  './*/meta.ts',
  { eager: true },
)
const sceneModules = import.meta.glob<{ createScene: ThreeSceneFactory }>(
  './*/scene.ts',
)

function folderId(path: string) {
  return path.match(/^\.\/([^/]+)\//)?.[1] ?? path
}

const sceneLoaders = new Map(
  Object.entries(sceneModules).map(([path, loader]) => [
    folderId(path),
    loader,
  ]),
)

export const TASKFLOW_THREE_BACKGROUNDS: TaskFlowThreeBackground[] =
  Object.entries(metaModules)
    .map(([path, module]) => ({
      ...module.default,
      id: module.default.id || folderId(path),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))

export function findThreeBackground(id: string) {
  return TASKFLOW_THREE_BACKGROUNDS.find((scene) => scene.id === id)
}

export async function loadThreeScene(id: string) {
  const loader = sceneLoaders.get(id)

  if (!loader) {
    throw new Error(`Unknown 3D background: ${id}`)
  }

  return loader()
}
