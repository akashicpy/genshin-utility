import { WEAPON_ASCENSION } from './costTables'
import { describe, expect, it } from 'vitest'
import {
  ascensionCost,
  characterAscensionCost,
  mergeCosts,
  talentCost,
  talentsCost,
  weaponAscensionCost,
} from './calc'
import type { Cost, Phase, Slot } from './types'

// helper: how many of slot/tier does this cost contain?
const qty = (cost: Cost, slot: Slot, tier = 0) =>
  cost.items.find((i) => i.slot === slot && i.tier === tier)?.qty ?? 0

describe('character ascension', () => {
  it('needs nothing up to level 20', () => {
    expect(characterAscensionCost(1)).toEqual({ mora: 0, items: [] })
    expect(characterAscensionCost(20).mora).toBe(0)
  })

  it('needs only the first phase for level 21', () => {
    expect(characterAscensionCost(21).mora).toBe(20_000)
  })

  it('level 80 needs five phases (the 80 breakpoint is only for going past it)', () => {
    expect(characterAscensionCost(80).mora).toBe(300_000)
    expect(qty(characterAscensionCost(80), 'gem', 3)).toBe(0)
  })

  it('level 90 matches the known full-ascension totals', () => {
    const c = characterAscensionCost(90)
    expect(c.mora).toBe(420_000)
    expect([0, 1, 2, 3].map((t) => qty(c, 'gem', t))).toEqual([1, 9, 9, 6])
    expect(qty(c, 'boss')).toBe(46)
    expect(qty(c, 'specialty')).toBe(168)
    expect([0, 1, 2].map((t) => qty(c, 'common', t))).toEqual([18, 30, 36])
  })
})

describe('talents', () => {
  it('level 1 costs nothing', () => {
    expect(talentCost(1)).toEqual({ mora: 0, items: [] })
  })

  it('one talent 1 -> 10 matches the known totals', () => {
    const c = talentCost(10)
    expect(c.mora).toBe(1_652_500)
    expect([0, 1, 2].map((t) => qty(c, 'book', t))).toEqual([3, 21, 38])
    expect([0, 1, 2].map((t) => qty(c, 'common', t))).toEqual([6, 22, 31])
    expect(qty(c, 'weekly')).toBe(6)
    expect(qty(c, 'crown')).toBe(1)
  })

  it('three talents add up independently', () => {
    const c = talentsCost([10, 1, 6])
    expect(c.mora).toBe(1_652_500 + 0 + talentCost(6).mora)
    expect(qty(c, 'crown')).toBe(1)
  })
})

describe('mergeCosts', () => {
  it('combines lines with the same slot and tier', () => {
    const merged = mergeCosts(talentCost(3), talentCost(3))
    expect(merged.mora).toBe(2 * (12_500 + 17_500))
    expect(qty(merged, 'common', 0)).toBe(12)
  })

  it('does not mutate its inputs', () => {
    const a = talentCost(3)
    const before = JSON.stringify(a)
    mergeCosts(a, a)
    expect(JSON.stringify(a)).toBe(before)
  })
})

describe('generic ascensionCost (used for weapons)', () => {
  const fake: Phase[] = [
    { level: 20, cost: { mora: 10, items: [{ slot: 'weaponDomain', tier: 0, qty: 5 }] } },
    { level: 40, cost: { mora: 20, items: [{ slot: 'weaponDomain', tier: 1, qty: 5 }] } },
  ]

  it('applies the same breakpoint rule as characters', () => {
    expect(ascensionCost(fake, 20).mora).toBe(0)
    expect(ascensionCost(fake, 21).mora).toBe(10)
    expect(ascensionCost(fake, 90).mora).toBe(30)
  })

  it('weapon tables add up to the wiki totals at level 90', () => {
    for (const [rarity, mora] of [[3, 105_000], [4, 150_000], [5, 225_000]] as const) {
      expect(ascensionCost(WEAPON_ASCENSION[rarity], 90).mora).toBe(mora)
    }
  })
})