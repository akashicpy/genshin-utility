import type { Slot } from './types'

export const ELEMENTS = [
  { value: 'anemo', label: 'Anemo' },
  { value: 'geo', label: 'Geo' },
  { value: 'electro', label: 'Electro' },
  { value: 'dendro', label: 'Dendro' },
  { value: 'hydro', label: 'Hydro' },
  { value: 'pyro', label: 'Pyro' },
  { value: 'cryo', label: 'Cryo' },
] as const
export type Element = (typeof ELEMENTS)[number]['value']

export const WEAPON_TYPES = [
  { value: 'sword', label: 'Sword' },
  { value: 'claymore', label: 'Claymore' },
  { value: 'polearm', label: 'Polearm' },
  { value: 'bow', label: 'Bow' },
  { value: 'catalyst', label: 'Catalyst' },
] as const
export type WeaponType = (typeof WEAPON_TYPES)[number]['value']

export type CharacterSlot = 'gem' | 'boss' | 'specialty' | 'common' | 'book' | 'weekly'
export type WeaponSlot = 'weaponDomain' | 'elite' | 'weaponCommon'

/** The material slots a character fills, in the order the form shows them. */
export const CHARACTER_SLOT_FIELDS: { slot: CharacterSlot; label: string }[] = [
  { slot: 'gem', label: 'Ascension gem' },
  { slot: 'boss', label: 'Boss drop' },
  { slot: 'specialty', label: 'Local specialty' },
  { slot: 'common', label: 'Common enemy drop' },
  { slot: 'book', label: 'Talent book' },
  { slot: 'weekly', label: 'Weekly boss drop' },
]

export const WEAPON_SLOT_FIELDS: { slot: WeaponSlot; label: string }[] = [
  { slot: 'weaponDomain', label: 'Domain material' },
  { slot: 'elite', label: 'Elite enemy drop' },
  { slot: 'weaponCommon', label: 'Common enemy drop' },
]

/** Which database column holds the family for each slot. */
export const CHARACTER_SLOT_COLUMN: Record<CharacterSlot, string> = {
  gem: 'gem_family_id',
  boss: 'boss_family_id',
  specialty: 'specialty_family_id',
  common: 'common_family_id',
  book: 'book_family_id',
  weekly: 'weekly_family_id',
}

export const WEAPON_SLOT_COLUMN: Record<WeaponSlot, string> = {
  weaponDomain: 'domain_family_id',
  elite: 'elite_family_id',
  weaponCommon: 'common_family_id',
}

export type SlotFamilyMap = Partial<Record<Slot, string>>