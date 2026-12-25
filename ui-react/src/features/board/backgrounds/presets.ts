import type { TaskFlowBackgroundPreset } from './types'

/**
 * Drop a new image into `./presets/` and it shows up in the background picker
 * automatically. Supported formats: svg, png, jpg, jpeg, webp.
 * File name becomes the id, e.g. `aurora-dunes.webp` -> `aurora-dunes`.
 */
const presetUrls = import.meta.glob<string>(
  './presets/*.{svg,png,jpg,jpeg,webp}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)

interface PresetCopy {
  name: string
  description: string
}

// Optional editorial copy. Files without an entry still appear automatically
// with a readable title derived from their file name.
const PRESET_COPY: Record<string, PresetCopy> = {
  'blue-hour': {
    name: 'Blue hour',
    description: 'Deep ocean blues with a soft cyan glow.',
  },
  glacier: {
    name: 'Glacier',
    description: 'Cool, airy layers of pale ice and steel.',
  },
  'signal-grid': {
    name: 'Signal grid',
    description: 'A midnight blueprint with a glowing horizon.',
  },
  'sunset-dunes': {
    name: 'Sunset dunes',
    description: 'Warm terracotta ridges under a low sun.',
  },
  evergreen: {
    name: 'Evergreen',
    description: 'Layered teal ridges and topographic lines.',
  },
  'violet-drift': {
    name: 'Violet drift',
    description: 'Soft lilac clouds drifting over indigo.',
  },
}

const CURATED_ORDER = Object.keys(PRESET_COPY)

function presetId(path: string) {
  const fileName = path.split('/').pop() ?? path
  return fileName.replace(/\.[^.]+$/, '')
}

function titleFromId(id: string) {
  return id
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export const TASKFLOW_BACKGROUNDS: TaskFlowBackgroundPreset[] = Object.entries(
  presetUrls,
)
  .map(([path, url]) => {
    const id = presetId(path)
    const copy = PRESET_COPY[id]

    return {
      id,
      url,
      name: copy?.name ?? titleFromId(id),
      description: copy?.description ?? 'TaskFlow wallpaper',
    }
  })
  .sort((a, b) => {
    const aOrder = CURATED_ORDER.indexOf(a.id)
    const bOrder = CURATED_ORDER.indexOf(b.id)

    if (aOrder === -1 && bOrder === -1) {
      return a.name.localeCompare(b.name)
    }

    if (aOrder === -1) {
      return 1
    }

    if (bOrder === -1) {
      return -1
    }

    return aOrder - bOrder
  })

export function findBackgroundPreset(id: string) {
  return TASKFLOW_BACKGROUNDS.find((preset) => preset.id === id)
}
