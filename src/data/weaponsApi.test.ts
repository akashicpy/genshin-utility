import { describe, expect, it } from 'vitest'
import { createFakeSupabase, fakeBlob } from '../__tests__/fakeSupabase'
import { deleteWeapon, listWeapons, saveWeapon, weaponFromRow, weaponToRow } from './weaponsApi'
import type { WeaponRecord } from './weaponsApi'

const mock = (overrides: Partial<WeaponRecord> = {}): WeaponRecord => ({
  id: 'mock-sword',
  name: 'Mock Sword',
  rarity: 4,
  weaponType: 'sword',
  imagePath: null,
  families: { weaponDomain: 'mock-domain', weaponCommon: 'mock-common' },
  ...overrides,
})

describe('weapons API', () => {
  it('maps slots to the right columns', () => {
    expect(weaponToRow(mock())).toMatchObject({
      weapon_type: 'sword',
      rarity: 4,
      domain_family_id: 'mock-domain',
      elite_family_id: null,
      common_family_id: 'mock-common',
    })
  })

  it('round-trips, including 3-star weapons', () => {
    expect(weaponFromRow(weaponToRow(mock()))).toEqual(mock())
    expect(weaponFromRow(weaponToRow(mock({ rarity: 3 }))).rarity).toBe(3)
  })

  it('creates, lists and deletes a weapon with its image under weapons/', async () => {
    const fake = createFakeSupabase()
    const saved = await saveWeapon(fake.client, { mode: 'create', weapon: mock(), newImage: fakeBlob() })
    expect(saved.imagePath).toMatch(/^weapons\/mock-sword-[0-9a-f]{8}\.webp$/)
    expect((await listWeapons(fake.client, { weaponType: 'sword' })).rows).toHaveLength(1)
    expect((await listWeapons(fake.client, { weaponType: 'bow' })).rows).toHaveLength(0)
    await deleteWeapon(fake.client, saved)
    expect(fake.tables.weapons).toHaveLength(0)
    expect(fake.files.size).toBe(0)
  })

  it('names the weapon in duplicate-id errors', async () => {
    const fake = createFakeSupabase({ weapons: [weaponToRow(mock())] })
    await expect(saveWeapon(fake.client, { mode: 'create', weapon: mock() })).rejects.toThrow('A weapon with this id already exists')
  })
})