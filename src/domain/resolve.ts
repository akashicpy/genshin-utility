import { itemIdOf } from './catalog'
import type { MaterialFamily, SlotFamilies } from './catalog'
import type { Cost, Slot } from './types'

export interface ResolvedItem {
  itemId: string
  name: string
  slot: Slot
  tier: number
  qty: number
  /** false if the catalog had no family/tier for this slot (shown with a generic name instead of crashing) */
  resolved: boolean
}

export interface ResolvedCost {
  mora: number
  items: ResolvedItem[]
}

/** Slots whose family is the same for every character. */
export const FIXED_SLOT_FAMILIES: SlotFamilies = { crown: 'crown_of_insight' }

const SLOT_ORDER: Slot[] = [
  'gem',
  'boss',
  'specialty',
  'common',
  'book',
  'weekly',
  'crown',
  'weaponDomain',
  'elite',
  'weaponCommon',
]

/**
 * Turn "gem tier 2 x3" into a real item with a name and id, and merge lines that
 * end up being the same item (e.g. a character's common drop and their weapon's
 * common drop can be the same enemy material).
 */
export function resolveCost(
  cost: Cost,
  slotFamilies: SlotFamilies,
  families: Record<string, MaterialFamily>,
): ResolvedCost {
  const merged = new Map<string, ResolvedItem>()

  for (const req of cost.items) {
    const familyId = slotFamilies[req.slot] ?? FIXED_SLOT_FAMILIES[req.slot]
    const tierInfo = familyId ? families[familyId]?.tiers[req.tier] : undefined

    const itemId = familyId && tierInfo ? itemIdOf(familyId, req.tier) : `unresolved:${req.slot}:${req.tier}`
    const name = tierInfo?.name ?? `${req.slot} (tier ${req.tier + 1})`

    const existing = merged.get(itemId)
    if (existing) {
      existing.qty += req.qty
    } else {
      merged.set(itemId, { itemId, name, slot: req.slot, tier: req.tier, qty: req.qty, resolved: Boolean(tierInfo) })
    }
  }

  const items = [...merged.values()].sort(
    (a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot) || a.tier - b.tier,
  )
  return { mora: cost.mora, items }
}