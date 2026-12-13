import { characterAscensionCost, talentsCost, weaponAscensionCost } from './calc'
import type { MaterialFamily, SlotFamilies } from './catalog'
import { CHARACTER_ASCENSION } from './costTables'
import type { CharacterPlan } from './playerData'
import { resolveCost } from './resolve'
import type { Cost, WeaponRarity } from './types'
import { WEAPON_EXP } from './weaponExp'

export type SectionKey = 'ascension' | 'talent' | 'weapon'
export interface NeedRow { key: string; name: string; icon?: string; need: number }

export function sectionRows(
  id: string, section: SectionKey, cost: Cost, slots: SlotFamilies, families: Record<string, MaterialFamily>,
): NeedRow[] {
  const resolved = resolveCost(cost, slots, families)
  const rows: NeedRow[] = resolved.items.map((item) => ({
    key: `${id}/${item.itemId}`,
    name: item.name,
    icon: families[item.itemId.split(':')[0]!]?.tiers[item.tier]?.icon,
    need: item.qty,
  }))
  if (resolved.mora) rows.unshift({ key: `${id}/mora`, name: 'Mora', need: resolved.mora })
  return rows
}

/** EXP needed for each character level-up: index 0 is level 1 -> 2, the last is 89 -> 90. */
const CHARACTER_EXP = [
  1000, 1325, 1700, 2150, 2625, 3150, 3725, 4350, 5000, 5700, 6450, 7225, 8050, 8925, 9825, 10750, 11725, 12725, 13775,
  14875, 16800, 18000, 19250, 20550, 21875, 23250, 24650, 26100, 27575, 29100, 30650, 32250, 33875, 35550, 37250, 38975,
  40750, 42575, 44425, 46300, 50625, 52700, 54775, 56900, 59075, 61275, 63525, 65800, 68125, 70475, 76500, 79050, 81650,
  84275, 86950, 89650, 92400, 95175, 98000, 100875, 108950, 112050, 115175, 118325, 121525, 124775, 128075, 131400,
  134775, 138175, 148700, 152375, 156075, 159825, 163600, 167425, 171300, 175225, 179175, 183175, 216225, 243025,
  273100, 306800, 344600, 386950, 434425, 487625, 547200,
]

/**
 * Mora spent using EXP books from level 1 to `target` (1 Mora per 5 EXP). Books can't be split, so each
 * stretch between ascensions rounds up to a whole 1,000 EXP book.
 */
export function levelingMora(target: number): number {
  let total = 0
  let from = 1
  for (const to of [...CHARACTER_ASCENSION.map((p) => p.level), 90]) {
    const end = Math.min(to, target)
    if (end <= from) break
    const exp = CHARACTER_EXP.slice(from - 1, end - 1).reduce((a, b) => a + b, 0)
    total += Math.ceil(exp / 1000) * 200
    from = to
  }
  return total
}

/** Weapon ascension materials, plus the Mora for both ascending and levelling. */
function weaponCost(rarity: WeaponRarity, target: number): Cost {
  const cost = weaponAscensionCost(rarity, target)
  return { ...cost, mora: cost.mora + weaponLevelingMora(rarity, target) }
}

/**
 * Mora spent levelling a weapon from 1 to `target` (1 Mora per 10 EXP). Each stretch between ascensions
 * rounds up to 200 EXP, the step that enhancement ores and fodder weapons come in.
 */
export function weaponLevelingMora(rarity: WeaponRarity, target: number): number {
  const total = WEAPON_EXP[rarity]
  let mora = 0
  let from = 1
  for (const to of [...CHARACTER_ASCENSION.map((p) => p.level), 90]) {
    const end = Math.min(to, target)
    if (end <= from) break
    mora += Math.ceil((total[end - 1]! - total[from - 1]!) / 200) * 20
    from = to
  }
  return mora
}

export function planSections(
  id: string, plan: CharacterPlan, slots: SlotFamilies,
  weapon: { rarity: WeaponRarity; families: SlotFamilies } | undefined,
  families: Record<string, MaterialFamily>,
) {
  const ascension = characterAscensionCost(plan.ascensionTarget)
  return {
    ascension: sectionRows(id, 'ascension', { ...ascension, mora: ascension.mora + levelingMora(plan.ascensionTarget) }, slots, families),
    talent: sectionRows(id, 'talent', talentsCost(plan.talentTargets), slots, families),
    weapon: weapon
      ? sectionRows(id, 'weapon', weaponCost(weapon.rarity, plan.weaponTarget), weapon.families, families)
      : [],
  }
}

/** One line per material, adding up what every section needs of it. */
export function summaryRows(sections: NeedRow[][]): NeedRow[] {
  const merged = new Map<string, NeedRow>()
  for (const row of sections.flat()) {
    const found = merged.get(row.key)
    if (found) found.need += row.need
    else merged.set(row.key, { ...row })
  }
  return [...merged.values()]
}

/** Hand the one stock out to the sections in order (ascension, talents, weapon) and note what each still lacks. */
export function coverSections(sections: NeedRow[][], had: Record<string, number>) {
  const left = { ...had }
  return sections.map((rows) =>
    rows.map((row) => {
      const used = Math.min(left[row.key] ?? 0, row.need)
      left[row.key] = (left[row.key] ?? 0) - used
      return { ...row, missing: row.need - used }
    }),
  )
}

/** Average of each section's average row completion, floored. Empty sections are skipped. */
export function progressPercent(sections: NeedRow[][], had: Record<string, number>): number {
  const scores = coverSections(sections, had)
    .filter((rows) => rows.length)
    .map((rows) => rows.reduce((sum, r) => sum + (r.need - r.missing) / r.need, 0) / rows.length)
  if (!scores.length) return 100
  return Math.floor((scores.reduce((a, b) => a + b, 0) / scores.length) * 100 + 1e-9)
}

const TALENT_CAP = [1, 1, 2, 4, 6, 8, 10] // by number of ascensions
export const talentCap = (level: number) => TALENT_CAP[CHARACTER_ASCENSION.filter((p) => level > p.level).length]!