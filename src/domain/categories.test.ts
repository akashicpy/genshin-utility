import { describe, expect, it } from 'vitest'
import { CATEGORIES, SLOT_CATEGORY, categoryLabel, tierCountFor, tierLabel } from './categories'
import type { Slot } from './types'

describe('categories', () => {
  it('knows how many tiers each category has', () => {
    expect(tierCountFor('gem')).toBe(4)
    expect(tierCountFor('talent_book')).toBe(3)
    expect(tierCountFor('boss')).toBe(1)
    expect(tierCountFor('weapon_domain')).toBe(4)
  })
  it('labels tiers sensibly', () => {
    expect(tierLabel('gem', 0)).toBe('Sliver')
    expect(tierLabel('talent_book', 2)).toBe('Philosophies')
    expect(tierLabel('common_drop', 1)).toBe('Tier 2')
    expect(tierLabel('boss', 0)).toBe('Item')
  })
  it('maps every material slot to a category that exists', () => {
    const slots: Slot[] = ['gem', 'boss', 'specialty', 'common', 'book', 'weekly', 'crown', 'weaponDomain', 'elite', 'weaponCommon']
    for (const slot of slots) {
      expect(CATEGORIES.some((c) => c.value === SLOT_CATEGORY[slot])).toBe(true)
    }
    // a character's and a weapon's common drops come from the same pool, so one family serves both
    expect(SLOT_CATEGORY.common).toBe(SLOT_CATEGORY.weaponCommon)
  })
  it('has a label for every category', () => {
    expect(categoryLabel('weekly_boss')).toBe('Weekly boss drop')
  })
})