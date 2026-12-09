import type { Character, MaterialFamily } from '../domain/catalog'

// MOCK DATA: stands in for the Supabase catalog until we build it.
// Names are deliberately generic so nothing here is mistaken for real game data.
export const MOCK_FAMILIES: Record<string, MaterialFamily> = {
  mock_gem: {
    id: 'mock_gem',
    name: 'Mock Gem',
    tiers: [{ name: 'Mock Gem Sliver' }, { name: 'Mock Gem Fragment' }, { name: 'Mock Gem Chunk' }, { name: 'Mock Gemstone' }],
  },
  mock_boss: { id: 'mock_boss', name: 'Mock Boss Drop', tiers: [{ name: 'Mock Boss Drop' }] },
  mock_specialty: { id: 'mock_specialty', name: 'Mock Specialty', tiers: [{ name: 'Mock Local Specialty' }] },
  mock_common: {
    id: 'mock_common',
    name: 'Mock Common Drop',
    tiers: [{ name: 'Mock Common Drop I' }, { name: 'Mock Common Drop II' }, { name: 'Mock Common Drop III' }],
  },
  mock_book: {
    id: 'mock_book',
    name: 'Mock Talent Book',
    tiers: [{ name: 'Mock Teachings' }, { name: 'Mock Guide' }, { name: 'Mock Philosophies' }],
  },
  mock_weekly: { id: 'mock_weekly', name: 'Mock Weekly Drop', tiers: [{ name: 'Mock Weekly Drop' }] },
  crown_of_insight: { id: 'crown_of_insight', name: 'Crown of Insight', tiers: [{ name: 'Crown of Insight' }] },
}

export const MOCK_CHARACTER: Character = {
  id: 'mock_character',
  name: 'Mock Character',
  element: 'Cryo',
  rarity: 5,
  families: {
    gem: 'mock_gem',
    boss: 'mock_boss',
    specialty: 'mock_specialty',
    common: 'mock_common',
    book: 'mock_book',
    weekly: 'mock_weekly',
  },
}