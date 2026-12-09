import type { SupabaseClient } from '@supabase/supabase-js'
import { slugify } from '../lib/slug'

export const IMAGE_BUCKET = 'images'
/** One year. Safe because every upload gets a brand-new file name, so a cached copy is never stale. */
export const CACHE_SECONDS = '31536000'

export type ImageFolder = 'materials' | 'characters' | 'weapons'

/** e.g. materials/vajrada-amethyst-t0-3f9a1c2b.webp (the random suffix is what makes cache-forever safe) */
export function newImagePath(folder: ImageFolder, name: string): string {
  const suffix = crypto.randomUUID().slice(0, 8)
  return `${folder}/${slugify(name)}-${suffix}.webp`
}

/** Upload an already-optimized WebP and return its path (the only thing we store in the database). */
export async function uploadImage(client: SupabaseClient, folder: ImageFolder, name: string, blob: Blob): Promise<string> {
  const path = newImagePath(folder, name)
  const { error } = await client.storage.from(IMAGE_BUCKET).upload(path, blob, {
    cacheControl: CACHE_SECONDS,
    contentType: 'image/webp',
    upsert: false,
  })
  if (error) throw new Error(`Image upload failed: ${error.message}`)
  return path
}

export async function removeImages(client: SupabaseClient, paths: string[]): Promise<void> {
  if (paths.length === 0) return
  const { error } = await client.storage.from(IMAGE_BUCKET).remove(paths)
  if (error) throw new Error(`Could not delete old images: ${error.message}`)
}

/** Public URL for a stored path, built from the project URL so no client is needed to render an <img>. */
export function imageUrl(path: string | null | undefined): string {
  const base = import.meta.env.VITE_SUPABASE_URL as string | undefined
  if (!path || !base) return ''
  return `${base.replace(/\/$/, '')}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`
}