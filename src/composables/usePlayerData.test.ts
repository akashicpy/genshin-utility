import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

// A minimal in-memory stand-in for the browser's localStorage
class FakeStorage {
  store = new Map<string, string>()
  getItem(key: string) {
    return this.store.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.store.set(key, String(value))
  }
}

let storage: FakeStorage

beforeEach(() => {
  storage = new FakeStorage()
  vi.stubGlobal('localStorage', storage)
  // The composable keeps module-level state, so reset modules to simulate a fresh page load
  vi.resetModules()
})

const fresh = () => import('./usePlayerData')

describe('usePlayerData', () => {
  it('starts empty', async () => {
    const { usePlayerData } = await fresh()
    expect(usePlayerData().selectedIds.value).toEqual([])
  })

  it('shares one state between callers', async () => {
    const { usePlayerData } = await fresh()
    const a = usePlayerData()
    const b = usePlayerData()
    a.addCharacter('c1')
    expect(b.isSelected('c1')).toBe(true)
  })

  it('saves to localStorage and restores after a "reload"', async () => {
    const first = await fresh()
    const p = first.usePlayerData()
    p.addCharacter('c1')
    p.updatePlan('c1', { ascensionTarget: 80 })
    p.setHad('gem_gold', 5)
    await nextTick() // the watcher flushes on the next tick

    vi.resetModules()
    const second = await fresh()
    const q = second.usePlayerData()
    expect(q.selectedIds.value).toEqual(['c1'])
    expect(q.data.value.plans.c1?.ascensionTarget).toBe(80)
    expect(q.data.value.had.gem_gold).toBe(5)
  })

  it('falls back to empty data when storage holds corrupt JSON', async () => {
    storage.setItem('prefarm:player-data', '{not json')
    const { usePlayerData } = await fresh()
    expect(usePlayerData().selectedIds.value).toEqual([])
  })

  it('clamps plan updates and removes items set to zero', async () => {
    const { usePlayerData } = await fresh()
    const p = usePlayerData()
    p.addCharacter('c1')
    p.updatePlan('c1', { ascensionTarget: 500, talentTargets: [10, 10, 99] })
    expect(p.data.value.plans.c1?.ascensionTarget).toBe(90)
    expect(p.data.value.plans.c1?.talentTargets).toEqual([10, 10, 10])
    p.setHad('x', 3)
    p.setHad('x', 0)
    expect('x' in p.data.value.had).toBe(false)
  })

  it('exports and imports, rejecting unusable text', async () => {
    const { usePlayerData } = await fresh()
    const p = usePlayerData()
    p.addCharacter('c1')
    p.setMora(900)
    const text = p.exportJson()

    p.removeCharacter('c1')
    p.setMora(0)
    expect(p.importJson(text)).toBe(true)
    expect(p.isSelected('c1')).toBe(true)
    expect(p.data.value.mora).toBe(900)

    expect(p.importJson('garbage')).toBe(false)
    expect(p.importJson('42')).toBe(false)
    expect(p.data.value.mora).toBe(900) // unchanged
  })
})