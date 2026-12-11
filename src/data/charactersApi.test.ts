import { describe, expect, it } from 'vitest'
import { createFakeSupabase, fakeBlob } from '../__tests__/fakeSupabase'
import { characterFromRow, characterToRow, deleteCharacter, listCharacters, saveCharacter } from './charactersApi'
import type { CharacterRecord } from './charactersApi'

const mock = (overrides: Partial<CharacterRecord> = {}): CharacterRecord => ({
  id: 'mock-character',
  name: 'Mock Character',
  element: 'cryo',
  rarity: 5,
  imagePath: null,
  releaseVersion: '5.4',
  families: { gem: 'mock-gem', boss: 'mock-boss' },
  ...overrides,
})

describe('character mapping', () => {
  it('maps to database columns, using null for unset slots', () => {
    const row = characterToRow(mock({ releaseVersion: '  ' }))
    expect(row).toMatchObject({
      id: 'mock-character',
      element: 'cryo',
      rarity: 5,
      image_path: null,
      release_version: null,
      gem_family_id: 'mock-gem',
      boss_family_id: 'mock-boss',
      specialty_family_id: null,
      common_family_id: null,
      book_family_id: null,
      weekly_family_id: null,
    })
  })

  it('round-trips, dropping unset slots', () => {
    const character = mock()
    expect(characterFromRow(characterToRow(character))).toEqual(character)
  })
})

describe('characters API', () => {
  it('creates a character with its portrait under characters/', async () => {
    const fake = createFakeSupabase()
    const saved = await saveCharacter(fake.client, { mode: 'create', character: mock(), newImage: fakeBlob() })
    expect(saved.imagePath).toMatch(/^characters\/mock-character-[0-9a-f]{8}\.webp$/)
    expect(fake.tables.characters).toHaveLength(1)
    expect(fake.files.size).toBe(1)
  })

  it('lists one element at a time, as records, with paging and search', async () => {
    const pyro = (i: number) =>
      characterToRow(mock({ id: `pyro-${String(i).padStart(3, '0')}`, name: `Pyro ${String(i).padStart(3, '0')}`, element: 'pyro' }))
    const fake = createFakeSupabase({
      characters: [characterToRow(mock()), ...Array.from({ length: 60 }, (_, i) => pyro(i))],
    })
    const cryo = await listCharacters(fake.client, { element: 'cryo' })
    expect(cryo).toEqual({ rows: [mock()], hasMore: false })

    const firstPyro = await listCharacters(fake.client, { element: 'pyro' })
    expect(firstPyro.rows).toHaveLength(50)
    expect(firstPyro.hasMore).toBe(true)
    expect(fake.queries[1]).toMatchObject({ eq: { element: 'pyro' }, range: [0, 50] })

    const found = await listCharacters(fake.client, { element: 'pyro', search: 'pyro 007' })
    expect(found.rows.map((r) => r.id)).toEqual(['pyro-007'])
  })

  it('on edit, replaces the portrait and deletes the old file', async () => {
    const existing = mock({ imagePath: 'characters/old.webp' })
    const fake = createFakeSupabase({ characters: [characterToRow(existing)] })
    const saved = await saveCharacter(fake.client, {
      mode: 'edit',
      character: { ...existing, name: 'Renamed' },
      newImage: fakeBlob(),
    })
    expect(saved.imagePath).not.toBe('characters/old.webp')
    expect(fake.removed).toEqual(['characters/old.webp'])
    expect(fake.tables.characters?.[0]?.name).toBe('Renamed')
  })

  it('on edit without a new image, keeps the existing one and removes nothing', async () => {
    const existing = mock({ imagePath: 'characters/keep.webp' })
    const fake = createFakeSupabase({ characters: [characterToRow(existing)] })
    const saved = await saveCharacter(fake.client, { mode: 'edit', character: existing, newImage: null })
    expect(saved.imagePath).toBe('characters/keep.webp')
    expect(fake.removed).toEqual([])
  })

  it('a duplicate id gives a plain message and removes the uploaded portrait', async () => {
    const fake = createFakeSupabase({ characters: [characterToRow(mock())] })
    await expect(saveCharacter(fake.client, { mode: 'create', character: mock(), newImage: fakeBlob() })).rejects.toThrow(
      'A character with this id already exists',
    )
    expect(fake.files.size).toBe(0)
  })

  it('a missing material (foreign key) gets a helpful message', async () => {
    const fake = createFakeSupabase({ failInsert: { code: '23503', message: 'fk' } })
    await expect(saveCharacter(fake.client, { mode: 'create', character: mock() })).rejects.toThrow('no longer exists')
  })

  it('fails loudly when an edit changes nothing', async () => {
    const fake = createFakeSupabase()
    await expect(saveCharacter(fake.client, { mode: 'edit', character: mock() })).rejects.toThrow('Nothing was updated')
  })

  it('deletes a character and its portrait', async () => {
    const existing = mock({ imagePath: 'characters/x.webp' })
    const fake = createFakeSupabase({ characters: [characterToRow(existing)] })
    await deleteCharacter(fake.client, existing)
    expect(fake.tables.characters).toHaveLength(0)
    expect(fake.removed).toEqual(['characters/x.webp'])
  })
})