/** Longest side, in pixels, for each kind of image. Icons show at ~48px, so 128 covers 2x screens. */
export const ICON_SIZE = 128
export const PORTRAIT_SIZE = 512

/** Scale (width, height) down so the longest side is at most maxSize. Never scales up. */
export function fitWithin(width: number, height: number, maxSize: number) {
  const scale = Math.min(1, maxSize / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/**
 * Shrink an image file and convert it to WebP, entirely in the browser,
 * so uploads stay small and the free storage quota lasts. Transparency is kept.
 */
export async function optimizeImage(file: Blob, maxSize: number, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const { width, height } = fitWithin(bitmap.width, bitmap.height, maxSize)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser does not support canvas, so images cannot be resized.')
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
  if (!blob || blob.type !== 'image/webp') {
    throw new Error('This browser could not convert the image to WebP.')
  }
  return blob
}
export const WEAPON_SIZE = 256