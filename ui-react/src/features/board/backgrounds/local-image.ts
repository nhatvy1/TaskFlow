import i18n from '@/i18n'

export const MAX_BOARD_IMAGE_BYTES = 12 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_IMAGE_EDGE = 1920

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () =>
      reject(new Error(i18n.t('background.errors.readImage', { ns: 'board' })))
    image.src = src
  })
}

/**
 * Resizes and compresses a local image so it fits comfortably in local
 * storage while still looking sharp as a full-bleed board background.
 */
export async function prepareLocalBackground(
  file: File,
): Promise<{ dataUrl: string; name: string }> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error(i18n.t('background.errors.imageType', { ns: 'board' }))
  }

  if (file.size > MAX_BOARD_IMAGE_BYTES) {
    throw new Error(i18n.t('background.errors.imageSize', { ns: 'board' }))
  }

  const objectUrl = URL.createObjectURL(file)

  try {
    const image = await loadImage(objectUrl)
    const sourceWidth = image.naturalWidth || image.width
    const sourceHeight = image.naturalHeight || image.height
    const scale = Math.min(
      1,
      MAX_IMAGE_EDGE / Math.max(sourceWidth, sourceHeight || 1),
    )
    const width = Math.max(1, Math.round(sourceWidth * scale))
    const height = Math.max(1, Math.round(sourceHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error(i18n.t('background.errors.processImage', { ns: 'board' }))
    }

    context.drawImage(image, 0, 0, width, height)
    const dataUrl = canvas.toDataURL('image/webp', 0.82)

    if (!dataUrl.startsWith('data:image/')) {
      throw new Error(i18n.t('background.errors.processImage', { ns: 'board' }))
    }

    return { dataUrl, name: file.name }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
