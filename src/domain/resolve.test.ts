import { describe, expect, it } from 'vitest'
import { characterAscensionCost, mergeCosts, talentCost } from './calc'
import { resolveCost } from './resolve'
import { MOCK_CHARACTER, MOCK_FAMILIES } from '../data/mockCatalog'
import type { Cost } from './types'

describe('resolveCost', () => {
  it('names items from the character families', () => {
    const resolved = resolveCost(characterAscensionCost(21), MOCK_CHARACTER.families, MOCK_FAMILIES)
    expect(resolved.mora).toBe(20_000)
    expect(resolved.items.map((i) => i.name)).toEqual([
      'Mock Gem Sliver',
      'Mock Local Specialty',
      'Mock Common Drop I',
    ])
    expect(resolved.items[0]?.itemId).toBe('mock_gem:0')
    expect(resolved.items.every((i) => i.resolved)).toBe(true)
  })

  it('orders items by slot, then tier', () => {
    const resolved = resolveCost(characterAscensionCost(90), MOCK_CHARACTER.families, MOCK_FAMILIES)
    const names = resolved.items.map((i) => i.name)
    expect(names.slice(0, 4)).toEqual(['Mock Gem Sliver', 'Mock Gem Fragment', 'Mock Gem Chunk', 'Mock Gemstone'])
    expect(names[4]).toBe('Mock Boss Drop')
  })

  it('merges slots that point at the same family (e.g. character + weapon common drops)', () => {
    const cost: Cost = {
      mora: 0,
      items: [
        { slot: 'common', tier: 1, qty: 3 },
        { slot: 'weaponCommon', tier: 1, qty: 4 },
      ],
    }
    const resolved = resolveCost(cost, { common: 'mock_common', weaponCommon: 'mock_common' }, MOCK_FAMILIES)
    expect(resolved.items).toHaveLength(1)
    expect(resolved.items[0]).toMatchObject({ itemId: 'mock_common:1', qty: 7 })
  })

  it('uses the fixed Crown of Insight family without the character mapping it', () => {
    const resolved = resolveCost(talentCost(10), MOCK_CHARACTER.families, MOCK_FAMILIES)
    expect(resolved.items.find((i) => i.slot === 'crown')?.name).toBe('Crown of Insight')
  })

  it('falls back to a generic name instead of crashing when the catalog is incomplete', () => {
    const resolved = resolveCost(characterAscensionCost(21), {}, MOCK_FAMILIES)
    expect(resolved.items.length).toBeGreaterThan(0)
    expect(resolved.items.every((i) => !i.resolved)).toBe(true)
    expect(resolved.items[0]?.name).toBe('gem (tier 1)')
  })

  it('keeps total quantities the same as the unresolved cost', () => {
    const cost = mergeCosts(characterAscensionCost(90), talentCost(10))
    const resolved = resolveCost(cost, MOCK_CHARACTER.families, MOCK_FAMILIES)
    const sum = (items: { qty: number }[]) => items.reduce((total, i) => total + i.qty, 0)
    expect(sum(resolved.items)).toBe(sum(cost.items))
  })
})