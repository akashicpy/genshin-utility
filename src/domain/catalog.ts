import type { Slot } from './types'

/**
 * A family of materials that come in tiers, e.g. a gem family:
 * Sliver -> Fragment -> Chunk -> Gemstone. The admin picks a FAMILY per slot,
 * and the app finds the tier it needs. Single-item families (boss drops,
 * local specialties, weekly drops) just have one tier.
 */
export interface MaterialFamily {
  id: string
  name: string
  /** Lowest tier first. */
  tiers: { name: string; icon?: string }[]
}

/** Which family fills which slot, e.g. { gem: 'vajrada_amethyst', boss: '...' } */
export type SlotFamilies = Partial<Record<Slot, string>>

export interface Character {
  id: string
  name: string
  element: string
  rarity: 4 | 5
  families: SlotFamilies
}

/**
 * Items don't get their own table: an item is "family + tier", so its id is
 * derived. This is the key used for the player's "had" counts.
 */
export const itemIdOf = (familyId: string, tier: number) => `${familyId}:${tier}`