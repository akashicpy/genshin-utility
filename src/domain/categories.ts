import type { Slot } from './types'

export type FamilyCategory =
  | 'gem'
  | 'boss'
  | 'specialty'
  | 'common_drop'
  | 'talent_book'
  | 'weekly_boss'
  | 'weapon_domain'
  | 'elite_drop'
  | 'other'

export const CATEGORIES: { value: FamilyCategory; label: string; tiers: number }[] = [
  { value: 'gem', label: 'Ascension gem', tiers: 4 },
  { value: 'boss', label: 'Boss drop', tiers: 1 },
  { value: 'specialty', label: 'Local specialty', tiers: 1 },
  { value: 'common_drop', label: 'Common enemy drop', tiers: 3 },
  { value: 'talent_book', label: 'Talent book', tiers: 3 },
  { value: 'weekly_boss', label: 'Weekly boss drop', tiers: 1 },
  { value: 'weapon_domain', label: 'Weapon domain material', tiers: 4 },
  { value: 'elite_drop', label: 'Elite enemy drop', tiers: 3 },
  { value: 'other', label: 'Other', tiers: 1 },
]

export const categoryLabel = (category: FamilyCategory) =>
  CATEGORIES.find((c) => c.value === category)?.label ?? category

/** How many tiers a family of this category has (a gem family has 4, a boss drop has 1). */
export const tierCountFor = (category: FamilyCategory) =>
  CATEGORIES.find((c) => c.value === category)?.tiers ?? 1

const GEM_TIERS = ['Sliver', 'Fragment', 'Chunk', 'Gemstone']
const BOOK_TIERS = ['Teachings', 'Guide', 'Philosophies']

/** Placeholder label for the Nth tier input in the admin form. */
export function tierLabel(category: FamilyCategory, index: number): string {
  if (category === 'gem') return GEM_TIERS[index] ?? `Tier ${index + 1}`
  if (category === 'talent_book') return BOOK_TIERS[index] ?? `Tier ${index + 1}`
  return tierCountFor(category) === 1 ? 'Item' : `Tier ${index + 1}`
}

/** Which family category can fill each material slot. The character/weapon forms use this to filter their selects. */
export const SLOT_CATEGORY: Record<Slot, FamilyCategory> = {
  gem: 'gem',
  boss: 'boss',
  specialty: 'specialty',
  common: 'common_drop',
  book: 'talent_book',
  weekly: 'weekly_boss',
  crown: 'other',
  weaponDomain: 'weapon_domain',
  elite: 'elite_drop',
  weaponCommon: 'common_drop',
}