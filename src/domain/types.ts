/**
 * A "slot" is a kind of material a character/weapon needs, NOT a specific item.
 * The admin picks a material family for each slot (e.g. gem slot -> Vajrada Amethyst),
 * and the app resolves slot + tier -> real item later.
 *
 * Tiers are 0-based indexes into the family, lowest first:
 *   gem:          0 Sliver, 1 Fragment, 2 Chunk, 3 Gemstone
 *   common:       0, 1, 2   (enemy drops)
 *   book:         0 Teachings, 1 Guide, 2 Philosophies
 *   weaponDomain: 0..3      (weapon ascension domain material)
 *   elite:        0..2      (elite enemy drops used by weapons)
 *   weaponCommon: 0..2      (common enemy drops used by weapons)
 * Single-item slots (boss, specialty, weekly, crown) always use tier 0.
 */
export type Slot =
  | 'gem'
  | 'boss'
  | 'specialty'
  | 'common'
  | 'book'
  | 'weekly'
  | 'crown'
  | 'weaponDomain'
  | 'elite'
  | 'weaponCommon'

export interface Requirement {
  slot: Slot
  tier: number
  qty: number
}

export interface Cost {
  mora: number
  items: Requirement[]
}

/**
 * One step in a cost table.
 * - Ascension tables: `level` is the breakpoint (20, 40, ...). The phase is needed
 *   when the target level is ABOVE it.
 * - Talent table: `level` is the talent level you reach (2..10).
 */
export interface Phase {
  level: number
  cost: Cost
}

export type WeaponRarity = 3 | 4 | 5