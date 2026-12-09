import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, fakeBlob } from '../__tests__/fakeSupabase'
import { CACHE_SECONDS, imageUrl, newImagePath, removeImages, uploadImage } from './storage'

afterEach(() => vi.unstubAllEnvs())

describe('storage helpers', () => {
  it('builds unique, slugged WebP paths', () => {
    const a = newImagePath('materials', 'Vajrada Amethyst t0')
    const b = newImagePath('materials', 'Vajrada Amethyst t0')
    expect(a).toMatch(/^materials\/vajrada-amethyst-t0-[0-9a-f]{8}\.webp$/)
    expect(a).not.toBe(b)
  })

  it('uploads with a long cache header and no overwriting', async () => {
    const fake = createFakeSupabase()
    const path = await uploadImage(fake.client, 'characters', 'Mock Character', fakeBlob())
    expect(fake.files.get(path)?.options).toMatchObject({ cacheControl: CACHE_SECONDS, contentType: 'image/webp', upsert: false })
  })

  it('reports upload failures', async () => {
    const fake = createFakeSupabase({ failUploadAt: 1 })
    await expect(uploadImage(fake.client, 'weapons', 'x', fakeBlob())).rejects.toThrow('upload exploded')
  })

  it('removes images, and does nothing for an empty list', async () => {
    const fake = createFakeSupabase()
    await removeImages(fake.client, [])
    await removeImages(fake.client, ['a.webp', 'b.webp'])
    expect(fake.removed).toEqual(['a.webp', 'b.webp'])
  })

  it('builds public URLs from the project URL', () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co/')
    expect(imageUrl('materials/x.webp')).toBe('https://abc.supabase.co/storage/v1/object/public/images/materials/x.webp')
    expect(imageUrl(null)).toBe('')
    expect(imageUrl(undefined)).toBe('')
  })
})