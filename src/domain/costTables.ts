import type { Phase, Requirement, Slot, WeaponRarity } from './types'

// tiny helper so the tables below stay readable
const r = (slot: Slot, tier: number, qty: number): Requirement => ({ slot, tier, qty })

/**
 * Character ascension. `level` = breakpoint; the phase is needed to go ABOVE it.
 * Written from memory: verify against the wiki before shipping.
 */
export const CHARACTER_ASCENSION: readonly Phase[] = [
  { level: 20, cost: { mora: 20_000, items: [r('gem', 0, 1), r('specialty', 0, 3), r('common', 0, 3)] } },
  { level: 40, cost: { mora: 40_000, items: [r('gem', 1, 3), r('boss', 0, 2), r('specialty', 0, 10), r('common', 0, 15)] } },
  { level: 50, cost: { mora: 60_000, items: [r('gem', 1, 6), r('boss', 0, 4), r('specialty', 0, 20), r('common', 1, 12)] } },
  { level: 60, cost: { mora: 80_000, items: [r('gem', 2, 3), r('boss', 0, 8), r('specialty', 0, 30), r('common', 1, 18)] } },
  { level: 70, cost: { mora: 100_000, items: [r('gem', 2, 6), r('boss', 0, 12), r('specialty', 0, 45), r('common', 2, 12)] } },
  { level: 80, cost: { mora: 120_000, items: [r('gem', 3, 6), r('boss', 0, 20), r('specialty', 0, 60), r('common', 2, 24)] } },
]

/**
 * Cost of ONE talent going from (level - 1) to `level`. All three talents
 * (normal attack, skill, burst) use the same table.
 * Written from memory: verify against the wiki before shipping.
 */
export const TALENT_LEVEL_UPS: readonly Phase[] = [
  { level: 2, cost: { mora: 12_500, items: [r('book', 0, 3), r('common', 0, 6)] } },
  { level: 3, cost: { mora: 17_500, items: [r('book', 1, 2), r('common', 1, 3)] } },
  { level: 4, cost: { mora: 25_000, items: [r('book', 1, 4), r('common', 1, 4)] } },
  { level: 5, cost: { mora: 30_000, items: [r('book', 1, 6), r('common', 1, 6)] } },
  { level: 6, cost: { mora: 37_500, items: [r('book', 1, 9), r('common', 1, 9)] } },
  { level: 7, cost: { mora: 120_000, items: [r('book', 2, 4), r('common', 2, 4), r('weekly', 0, 1)] } },
  { level: 8, cost: { mora: 260_000, items: [r('book', 2, 6), r('common', 2, 6), r('weekly', 0, 1)] } },
  { level: 9, cost: { mora: 450_000, items: [r('book', 2, 12), r('common', 2, 9), r('weekly', 0, 2)] } },
  { level: 10, cost: { mora: 700_000, items: [r('book', 2, 16), r('common', 2, 12), r('weekly', 0, 2), r('crown', 0, 1)] } },
]

/** Weapon ascension per rarity. Source: Genshin Impact wiki. */
export const WEAPON_ASCENSION: Record<WeaponRarity, readonly Phase[]> = {
  3: [
    { level: 20, cost: { mora: 5_000, items: [r('weaponDomain', 0, 2), r('elite', 0, 2), r('weaponCommon', 0, 1)] } },
    { level: 40, cost: { mora: 10_000, items: [r('weaponDomain', 1, 2), r('elite', 0, 8), r('weaponCommon', 0, 5)] } },
    { level: 50, cost: { mora: 15_000, items: [r('weaponDomain', 1, 4), r('elite', 1, 4), r('weaponCommon', 1, 4)] } },
    { level: 60, cost: { mora: 20_000, items: [r('weaponDomain', 2, 2), r('elite', 1, 8), r('weaponCommon', 1, 6)] } },
    { level: 70, cost: { mora: 25_000, items: [r('weaponDomain', 2, 4), r('elite', 2, 6), r('weaponCommon', 2, 4)] } },
    { level: 80, cost: { mora: 30_000, items: [r('weaponDomain', 3, 3), r('elite', 2, 12), r('weaponCommon', 2, 8)] } },
  ],
  4: [
    { level: 20, cost: { mora: 5_000, items: [r('weaponDomain', 0, 3), r('elite', 0, 3), r('weaponCommon', 0, 2)] } },
    { level: 40, cost: { mora: 15_000, items: [r('weaponDomain', 1, 3), r('elite', 0, 12), r('weaponCommon', 0, 8)] } },
    { level: 50, cost: { mora: 20_000, items: [r('weaponDomain', 1, 6), r('elite', 1, 6), r('weaponCommon', 1, 6)] } },
    { level: 60, cost: { mora: 30_000, items: [r('weaponDomain', 2, 3), r('elite', 1, 12), r('weaponCommon', 1, 9)] } },
    { level: 70, cost: { mora: 35_000, items: [r('weaponDomain', 2, 6), r('elite', 2, 9), r('weaponCommon', 2, 6)] } },
    { level: 80, cost: { mora: 45_000, items: [r('weaponDomain', 3, 4), r('elite', 2, 18), r('weaponCommon', 2, 12)] } },
  ],
  5: [
    { level: 20, cost: { mora: 10_000, items: [r('weaponDomain', 0, 5), r('elite', 0, 5), r('weaponCommon', 0, 3)] } },
    { level: 40, cost: { mora: 20_000, items: [r('weaponDomain', 1, 5), r('elite', 0, 18), r('weaponCommon', 0, 12)] } },
    { level: 50, cost: { mora: 30_000, items: [r('weaponDomain', 1, 9), r('elite', 1, 9), r('weaponCommon', 1, 9)] } },
    { level: 60, cost: { mora: 45_000, items: [r('weaponDomain', 2, 5), r('elite', 1, 18), r('weaponCommon', 1, 14)] } },
    { level: 70, cost: { mora: 55_000, items: [r('weaponDomain', 2, 9), r('elite', 2, 14), r('weaponCommon', 2, 9)] } },
    { level: 80, cost: { mora: 65_000, items: [r('weaponDomain', 3, 6), r('elite', 2, 27), r('weaponCommon', 2, 18)] } },
  ],
}

export const MAX_CHARACTER_LEVEL = 90
export const MAX_TALENT_LEVEL = 10