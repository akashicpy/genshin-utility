import { computed, ref, watch } from 'vue'
import {
  MAX_ITEM_COUNT,
  clampInt,
  createDefaultPlan,
  createEmptyPlayerData,
  parsePlayerData,
  sanitizePlan,
} from '../domain/playerData'
import type { CharacterPlan, PlayerData } from '../domain/playerData'

export const STORAGE_KEY = 'prefarm:player-data'

function load(): PlayerData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? parsePlayerData(JSON.parse(raw)) : createEmptyPlayerData()
  } catch {
    // corrupt JSON, or storage blocked (private mode): start fresh instead of crashing
    return createEmptyPlayerData()
  }
}

// ---- Module-level state -------------------------------------------------
// This runs ONCE, when the file is first imported. Every component that calls
// usePlayerData() gets the same `data`, so this file doubles as a tiny store.
// (React comparison: closest to a Zustand store, not to a hook with its own state.)
const data = ref<PlayerData>(load())

// Save whenever anything inside `data` changes. `deep: true` is needed because
// we mutate nested fields (data.value.had[id] = 5) instead of replacing the object.
watch(
  data,
  (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    } catch {
      // storage full or unavailable: the app keeps working, it just won't persist
    }
  },
  { deep: true },
)

export function usePlayerData() {
  // like useMemo: recalculates only when data.value.plans changes
  const selectedIds = computed(() => Object.keys(data.value.plans))

  const isSelected = (characterId: string) => characterId in data.value.plans

  function addCharacter(characterId: string) {
    if (!isSelected(characterId)) data.value.plans[characterId] = createDefaultPlan()
  }

  function removeCharacter(characterId: string) {
    delete data.value.plans[characterId] // Vue 3 tracks added/deleted keys, no special API needed
    clearHad(`${characterId}/`)
  }

  /** Forget owned counts whose key starts with `prefix` (one character, or one of its sections). */
  function clearHad(prefix: string) {
    for (const key of Object.keys(data.value.had)) if (key.startsWith(prefix)) delete data.value.had[key]
  }

  /** Change some fields of a plan. Values are clamped, so a bad slider value can't corrupt saved data. */
  function updatePlan(characterId: string, patch: Partial<CharacterPlan>) {
    const current = data.value.plans[characterId]
    if (!current) return
    data.value.plans[characterId] = sanitizePlan({ ...current, ...patch })
  }

  function setHad(itemId: string, quantity: number) {
    const n = clampInt(quantity, 0, MAX_ITEM_COUNT, 0)
    if (n === 0) delete data.value.had[itemId]
    else data.value.had[itemId] = n
  }

  function setMora(amount: number) {
    data.value.mora = clampInt(amount, 0, MAX_ITEM_COUNT, 0)
  }

  /** For the "Export" button: the text to put in a downloaded .json file. */
  const exportJson = () => JSON.stringify(data.value, null, 2)

  /** For the "Import" button. Returns false (and changes nothing) if the text isn't usable. */
  function importJson(text: string): boolean {
    try {
      const parsed: unknown = JSON.parse(text)
      if (typeof parsed !== 'object' || parsed === null) return false
      data.value = parsePlayerData(parsed)
      return true
    } catch {
      return false
    }
  }

  return {
    data,
    selectedIds,
    isSelected,
    addCharacter,
    removeCharacter,
    updatePlan,
    setHad,
    clearHad,
    setMora,
    exportJson,
    importJson,
  }
}