import { describe, expect, it } from 'vitest'
import {
  clampInt,
  createDefaultPlan,
  createEmptyPlayerData,
  parsePlayerData,
  sanitizePlan,
} from './playerData'

describe('clampInt', () => {
  it('clamps and rounds', () => {
    expect(clampInt(150, 1, 90)).toBe(90)
    expect(clampInt(-5, 0, 10)).toBe(0)
    expect(clampInt(7.6, 1, 10)).toBe(8)
  })
  it('uses the fallback for non-numbers', () => {
    expect(clampInt('abc', 1, 90, 42)).toBe(42)
    expect(clampInt(undefined, 1, 90, 42)).toBe(42)
    expect(clampInt(NaN, 1, 90, 42)).toBe(42)
  })
})

describe('sanitizePlan', () => {
  it('returns the default plan for garbage', () => {
    expect(sanitizePlan(null)).toEqual(createDefaultPlan())
    expect(sanitizePlan('nope')).toEqual(createDefaultPlan())
  })
  it('clamps out-of-range values and fills missing talents', () => {
    const plan = sanitizePlan({ ascensionTarget: 999, talentTargets: [12, 0], weaponTarget: -3, weaponId: '' })
    expect(plan.ascensionTarget).toBe(90)
    expect(plan.talentTargets).toEqual([10, 1, 9])
    expect(plan.weaponTarget).toBe(1)
    expect(plan.weaponId).toBeNull()
  })
})

describe('parsePlayerData', () => {
  it('returns empty data for non-objects', () => {
    expect(parsePlayerData(undefined)).toEqual(createEmptyPlayerData())
    expect(parsePlayerData([1, 2])).toEqual(createEmptyPlayerData())
  })
  it('round-trips valid data', () => {
    const data = {
      schemaVersion: 1,
      plans: { c1: { ascensionTarget: 80, talentTargets: [8, 9, 10], weaponId: 'w1', weaponTarget: 70 } },
      had: { gem_gold: 4 },
      mora: 12345,
    }
    expect(parsePlayerData(JSON.parse(JSON.stringify(data)))).toEqual(data)
  })
  it('drops zero/invalid counts and unsafe keys', () => {
    const parsed = parsePlayerData(
      JSON.parse('{"had":{"a":0,"b":"x","c":3,"__proto__":5},"plans":{"__proto__":{}}}'),
    )
    expect(parsed.had).toEqual({ c: 3 })
    expect(Object.keys(parsed.plans)).toEqual([])
  })
})