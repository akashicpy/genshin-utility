import {
  CHARACTER_ASCENSION,
  TALENT_LEVEL_UPS,
  WEAPON_ASCENSION,
} from './costTables'
import type { Cost, Phase, WeaponRarity } from './types'

export const emptyCost = (): Cost => ({ mora: 0, items: [] })

/** Add several costs together, combining lines that share the same slot + tier. */
export function mergeCosts(...costs: Cost[]): Cost {
  const byKey = new Map<string, { slot: Cost['items'][number]['slot']; tier: number; qty: number }>()
  let mora = 0

  for (const cost of costs) {
    mora += cost.mora
    for (const item of cost.items) {
      const key = `${item.slot}:${item.tier}`
      const existing = byKey.get(key)
      if (existing) existing.qty += item.qty
      else byKey.set(key, { ...item })
    }
  }
  return { mora, items: [...byKey.values()] }
}

/**
 * Works for characters AND weapons: a phase is needed when the target level
 * is ABOVE its breakpoint (e.g. target 80 needs phases 20..70, not 80).
 */
export function ascensionCost(phases: readonly Phase[], targetLevel: number): Cost {
  return mergeCosts(...phases.filter((p) => targetLevel > p.level).map((p) => p.cost))
}

export const characterAscensionCost = (targetLevel: number): Cost =>
  ascensionCost(CHARACTER_ASCENSION, targetLevel)

export const weaponAscensionCost = (rarity: WeaponRarity, targetLevel: number): Cost =>
  ascensionCost(WEAPON_ASCENSION[rarity], targetLevel)

/** One talent from level 1 up to `targetLevel`. */
export function talentCost(targetLevel: number): Cost {
  return mergeCosts(
    ...TALENT_LEVEL_UPS.filter((p) => p.level <= targetLevel).map((p) => p.cost),
  )
}

/** Normal attack, elemental skill, elemental burst. */
export function talentsCost(targets: readonly [number, number, number]): Cost {
  return mergeCosts(...targets.map(talentCost))
}