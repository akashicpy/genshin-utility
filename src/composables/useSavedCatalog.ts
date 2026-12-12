import { reactive, ref, watchEffect } from 'vue'
import { characterFromRow } from '../data/charactersApi'
import type { CharacterRecord } from '../data/charactersApi'
import type { EntityRow, EntityTable } from '../data/entityApi'
import { weaponFromRow } from '../data/weaponsApi'
import type { WeaponRecord } from '../data/weaponsApi'
import type { MaterialFamily } from '../domain/catalog'
import { FIXED_SLOT_FAMILIES } from '../domain/resolve'
import { getSupabase } from '../lib/supabase'
import { useFamilyCache } from './useFamilyCache'
import { usePlayerData } from './usePlayerData'

// Loads only the characters, weapons and materials the player has saved. null = removed by the admin.
const characters = reactive(new Map<string, CharacterRecord | null>())
const weapons = reactive(new Map<string, WeaponRecord | null>())
const pending = new Set<string>()

export function useSavedCatalog() {
  const { data } = usePlayerData()
  const families = useFamilyCache()
  const error = ref('')

  async function fetchInto<T>(table: EntityTable, ids: string[], map: Map<string, T | null>, from: (row: EntityRow) => T) {
    const missing = ids.filter((id) => !map.has(id) && !pending.has(`${table}/${id}`))
    if (!missing.length) return
    missing.forEach((id) => pending.add(`${table}/${id}`))
    try {
      const result = await getSupabase().from(table).select('*').in('id', missing)
      if (result.error) throw new Error(result.error.message)
      const rows = (result.data ?? []) as EntityRow[]
      for (const id of missing) {
        const row = rows.find((r) => r.id === id)
        map.set(id, row ? from(row) : null)
      }
    } catch {
      error.value = 'Could not load your characters. Check your connection and reload.'
    } finally {
      missing.forEach((id) => pending.delete(`${table}/${id}`))
    }
  }

  watchEffect(() => {
    void fetchInto('characters', Object.keys(data.value.plans), characters, characterFromRow)
    void fetchInto('weapons', Object.values(data.value.plans).flatMap((p) => p.weaponId ?? []), weapons, weaponFromRow)
  })
  watchEffect(() => {
    const used = [...characters.values(), ...weapons.values()].flatMap((x) => Object.values(x?.families ?? {}))
    if (used.length) void families.ensure([...new Set([...used, ...Object.values(FIXED_SLOT_FAMILIES)])])
  })

  /** The cached families for these slot maps, in the shape the cost resolver wants. */
  const familiesFor = (...slots: object[]) => {
    const result: Record<string, MaterialFamily> = {}
    for (const id of [...slots.flatMap((s) => Object.values(s) as string[]), ...Object.values(FIXED_SLOT_FAMILIES)]) {
      const family = families.get(id)
      if (family) result[id] = family
    }
    return result
  }

  return { characters, weapons, familiesFor, error }
}