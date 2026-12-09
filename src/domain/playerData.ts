import { MAX_CHARACTER_LEVEL, MAX_TALENT_LEVEL } from './costTables'

/** What one player wants for ONE character. Costs are never stored: they are computed from this. */
export interface CharacterPlan {
  ascensionTarget: number // 1..90
  talentTargets: [number, number, number] // normal attack, skill, burst: 1..10
  weaponId: string | null // any weapon the player picked
  weaponTarget: number // 1..90
}

/** Everything we keep in the player's browser. */
export interface PlayerData {
  schemaVersion: 1
  plans: Record<string, CharacterPlan> // keyed by character id
  had: Record<string, number> // keyed by item id -> how many the player owns
  mora: number
}

const MAX_COUNT = 1_000_000_000

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

// '__proto__' as an object key can corrupt the object it is assigned to
const isSafeKey = (key: string) => key !== '__proto__'

/** Turn anything into an integer between min and max (fallback if it is not a number). */
export function clampInt(value: unknown, min: number, max: number, fallback = min): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

export const createEmptyPlayerData = (): PlayerData => ({
  schemaVersion: 1,
  plans: {},
  had: {},
  mora: 0,
})

export const createDefaultPlan = (): CharacterPlan => ({
  ascensionTarget: MAX_CHARACTER_LEVEL,
  talentTargets: [9, 9, 9],
  weaponId: null,
  weaponTarget: MAX_CHARACTER_LEVEL,
})

/** Fix up a plan that may be partial, hand-edited or from an older version. */
export function sanitizePlan(raw: unknown): CharacterPlan {
  const base = createDefaultPlan()
  if (!isRecord(raw)) return base
  const talents = Array.isArray(raw.talentTargets) ? raw.talentTargets : []
  return {
    ascensionTarget: clampInt(raw.ascensionTarget, 1, MAX_CHARACTER_LEVEL, base.ascensionTarget),
    talentTargets: [0, 1, 2].map((i) =>
      clampInt(talents[i], 1, MAX_TALENT_LEVEL, base.talentTargets[i]),
    ) as [number, number, number],
    weaponId: typeof raw.weaponId === 'string' && raw.weaponId ? raw.weaponId : null,
    weaponTarget: clampInt(raw.weaponTarget, 1, MAX_CHARACTER_LEVEL, base.weaponTarget),
  }
}

/**
 * Parse whatever came out of localStorage or an imported file. Never throws:
 * bad data becomes empty/default data. Future schema migrations go here.
 */
export function parsePlayerData(raw: unknown): PlayerData {
  const result = createEmptyPlayerData()
  if (!isRecord(raw)) return result

  if (isRecord(raw.plans)) {
    for (const [id, plan] of Object.entries(raw.plans)) {
      if (isSafeKey(id)) result.plans[id] = sanitizePlan(plan)
    }
  }
  if (isRecord(raw.had)) {
    for (const [id, qty] of Object.entries(raw.had)) {
      const n = clampInt(qty, 0, MAX_COUNT, 0)
      if (isSafeKey(id) && n > 0) result.had[id] = n
    }
  }
  result.mora = clampInt(raw.mora, 0, MAX_COUNT, 0)
  return result
}

export const MAX_ITEM_COUNT = MAX_COUNT