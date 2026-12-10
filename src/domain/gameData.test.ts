import { describe, expect, it } from 'vitest'
import { CATEGORIES, SLOT_CATEGORY } from './categories'
import {
  CHARACTER_SLOT_COLUMN,
  CHARACTER_SLOT_FIELDS,
  ELEMENTS,
  WEAPON_SLOT_COLUMN,
  WEAPON_SLOT_FIELDS,
  WEAPON_TYPES,
} from './gameData'

describe('gameData', () => {
  it('every form slot has a database column and a category', () => {
    for (const { slot } of CHARACTER_SLOT_FIELDS) {
      expect(CHARACTER_SLOT_COLUMN[slot]).toMatch(/_family_id$/)
      expect(CATEGORIES.some((c) => c.value === SLOT_CATEGORY[slot])).toBe(true)
    }
    for (const { slot } of WEAPON_SLOT_FIELDS) {
      expect(WEAPON_SLOT_COLUMN[slot]).toMatch(/_family_id$/)
      expect(CATEGORIES.some((c) => c.value === SLOT_CATEGORY[slot])).toBe(true)
    }
  })

  it('columns are unique within a table', () => {
    expect(new Set(Object.values(CHARACTER_SLOT_COLUMN)).size).toBe(6)
    expect(new Set(Object.values(WEAPON_SLOT_COLUMN)).size).toBe(3)
  })

  it('matches the values the database allows', () => {
    expect(ELEMENTS.map((e) => e.value).sort()).toEqual(['anemo', 'cryo', 'dendro', 'electro', 'geo', 'hydro', 'pyro'])
    expect(WEAPON_TYPES.map((t) => t.value).sort()).toEqual(['bow', 'catalyst', 'claymore', 'polearm', 'sword'])
  })
})