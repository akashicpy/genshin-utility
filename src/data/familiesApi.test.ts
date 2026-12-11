import { describe, expect, it } from 'vitest'
import { createFakeSupabase, fakeBlob } from '../__tests__/fakeSupabase'
import { deleteFamily, listFamiliesByCategory, listFamiliesByIds, listFamiliesPage, saveFamily } from './familiesApi'
import type { FamilyRow } from './familiesApi'

const gem = (overrides: Partial<FamilyRow> = {}): FamilyRow => ({
  id: 'mock-gem',
  name: 'Mock Gem',
  category: 'gem',
  tiers: [{ name: 'Sliver' }, { name: 'Fragment' }],
  ...overrides,
})

describe('familiesApi', () => {
  describe('listing never loads everything', () => {
    const many = Array.from({ length: 120 }, (_, i) =>
      gem({ id: `gem-${String(i).padStart(3, '0')}`, name: `Gem ${String(i).padStart(3, '0')}` }),
    )
    const boss = (id: string) => gem({ id, name: id, category: 'boss', tiers: [{ name: id }] })

    it('returns one page of one category, with hasMore', async () => {
      const fake = createFakeSupabase({ families: [...many, boss('boss-1')] })
      const first = await listFamiliesPage(fake.client, { category: 'gem' })
      expect(first.rows).toHaveLength(50)
      expect(first.hasMore).toBe(true)
      expect(first.rows[0]?.id).toBe('gem-000')
      expect(fake.queries[0]).toMatchObject({ eq: { category: 'gem' }, range: [0, 50] })

      const last = await listFamiliesPage(fake.client, { category: 'gem', page: 2 })
      expect(last.rows).toHaveLength(20)
      expect(last.hasMore).toBe(false)
      expect(last.rows[0]?.id).toBe('gem-100')
    })

    it('never returns another category', async () => {
      const fake = createFakeSupabase({ families: [...many, boss('boss-1')] })
      const result = await listFamiliesPage(fake.client, { category: 'boss' })
      expect(result.rows.map((r) => r.id)).toEqual(['boss-1'])
    })

    it('searches by name on the server, escaping wildcards', async () => {
      const fake = createFakeSupabase({ families: [gem({ id: 'a', name: '50% Gem' }), gem({ id: 'b', name: 'Plain Gem' })] })
      const result = await listFamiliesPage(fake.client, { category: 'gem', search: ' 50% ' })
      expect(result.rows.map((r) => r.id)).toEqual(['a'])
      expect(fake.queries[0]?.ilike).toEqual({ name: '%50\\%%' })
    })

    it('fetches the families of one category for pickers, capped', async () => {
      const fake = createFakeSupabase({ families: [...many, boss('boss-1')] })
      const rows = await listFamiliesByCategory(fake.client, 'gem')
      expect(rows).toHaveLength(120)
      expect(fake.queries[0]?.eq).toEqual({ category: 'gem' })
      expect(fake.queries[0]?.limit).toBe(1000)
    })

    it('fetches only the requested ids, and nothing for an empty list', async () => {
      const fake = createFakeSupabase({ families: many })
      expect((await listFamiliesByIds(fake.client, ['gem-001', 'gem-002'])).map((r) => r.id)).toEqual(['gem-001', 'gem-002'])
      await listFamiliesByIds(fake.client, [])
      expect(fake.queries).toHaveLength(1)
    })
  })

  it('creates a family and stores icon paths, not images', async () => {
    const fake = createFakeSupabase()
    const saved = await saveFamily(fake.client, { mode: 'create', family: gem(), newIcons: [fakeBlob('a'), null] })
    expect(saved.tiers[0]?.icon).toMatch(/^materials\/mock-gem-t0-[0-9a-f]{8}\.webp$/)
    expect(saved.tiers[1]?.icon).toBeUndefined()
    expect(fake.rows).toHaveLength(1)
    expect(fake.files.size).toBe(1)
  })

  it('reports a duplicate id in plain words and cleans up the files it uploaded', async () => {
    const fake = createFakeSupabase({ families: [gem()] })
    await expect(
      saveFamily(fake.client, { mode: 'create', family: gem(), newIcons: [fakeBlob()] }),
    ).rejects.toThrow('already exists')
    expect(fake.files.size).toBe(0) // the new upload was removed again
    expect(fake.rows).toHaveLength(1)
  })

  it('removes earlier uploads when a later upload fails, and saves nothing', async () => {
    const fake = createFakeSupabase({ failUploadAt: 2 })
    await expect(
      saveFamily(fake.client, { mode: 'create', family: gem(), newIcons: [fakeBlob(), fakeBlob()] }),
    ).rejects.toThrow('upload exploded')
    expect(fake.files.size).toBe(0)
    expect(fake.rows).toHaveLength(0)
  })

  it('on edit, keeps unchanged icons, replaces changed ones, and deletes the replaced file', async () => {
    const fake = createFakeSupabase({
      families: [gem({ tiers: [{ name: 'Sliver', icon: 'materials/old-0.webp' }, { name: 'Fragment', icon: 'materials/old-1.webp' }] })],
    })
    const saved = await saveFamily(fake.client, {
      mode: 'edit',
      family: gem({ name: 'Renamed Gem', tiers: [{ name: 'Sliver', icon: 'materials/old-0.webp' }, { name: 'Fragment', icon: 'materials/old-1.webp' }] }),
      newIcons: [null, fakeBlob()],
    })
    expect(saved.tiers[0]?.icon).toBe('materials/old-0.webp')
    expect(saved.tiers[1]?.icon).toMatch(/^materials\/mock-gem-t1-/)
    expect(fake.removed).toEqual(['materials/old-1.webp'])
    expect(fake.rows[0]?.name).toBe('Renamed Gem')
  })

  it('on edit, fails loudly if nothing was updated (e.g. blocked by security rules)', async () => {
    const fake = createFakeSupabase() // no rows at all
    await expect(saveFamily(fake.client, { mode: 'edit', family: gem(), newIcons: [] })).rejects.toThrow('Nothing was updated')
  })

  it('explains why a family in use cannot be deleted', async () => {
    const fake = createFakeSupabase({ families: [gem()], inUse: ['mock-gem'] })
    await expect(deleteFamily(fake.client, gem())).rejects.toThrow('still used by a character or weapon')
    expect(fake.rows).toHaveLength(1)
  })

  it('deletes a family and its icons', async () => {
    const family = gem({ tiers: [{ name: 'Sliver', icon: 'materials/a.webp' }, { name: 'Fragment' }] })
    const fake = createFakeSupabase({ families: [family] })
    await deleteFamily(fake.client, family)
    expect(fake.rows).toHaveLength(0)
    expect(fake.removed).toEqual(['materials/a.webp'])
  })
})