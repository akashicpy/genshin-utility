import { reactive } from 'vue'
import { listFamiliesByIds } from '../data/familiesApi'
import type { FamilyRow } from '../data/familiesApi'
import { getSupabase } from '../lib/supabase'

// Families we have already seen, by id. Pickers use it to show the SELECTED family's name and icons
// without loading any lists: only the few ids actually in use are ever fetched.
const cache = reactive(new Map<string, FamilyRow>())
const failed = reactive(new Set<string>())
const pending = new Set<string>()

export function useFamilyCache() {
  const remember = (rows: FamilyRow[]) => {
    for (const row of rows) {
      cache.set(row.id, row)
      failed.delete(row.id)
    }
  }
  const get = (id: string) => cache.get(id)
  const hasFailed = (id: string) => failed.has(id)

  /** Fetch the families for these ids, skipping ones we already have. */
  async function ensure(ids: string[]) {
    const missing = ids.filter((id) => id && !cache.has(id) && !pending.has(id))
    if (missing.length === 0) return
    for (const id of missing) pending.add(id)
    try {
      remember(await listFamiliesByIds(getSupabase(), missing))
      for (const id of missing) if (!cache.has(id)) failed.add(id) // asked for, but it does not exist
    } catch {
      for (const id of missing) failed.add(id)
    } finally {
      for (const id of missing) pending.delete(id)
    }
  }

  return { remember, get, hasFailed, ensure }
}