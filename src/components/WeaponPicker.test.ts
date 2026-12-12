// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WEAPON_TYPES } from '../domain/gameData'
import { weaponFromRow, weaponToRow } from '../data/weaponsApi'
import type { WeaponRecord } from '../data/weaponsApi'
import { createFakeSupabase } from '../__tests__/fakeSupabase'

const make = (id: string, name: string, weaponType: WeaponRecord['weaponType'], rarity: WeaponRecord['rarity'] = 4) =>
  weaponToRow({ id, name, rarity, weaponType, imagePath: `weapons/${id}.webp`, families: {} })

const weapons = [make('alpha-sword', 'Alpha Sword', 'sword', 5), make('beta-bow', 'Beta Bow', 'bow'), make('gamma-bow', 'Gamma Bow', 'bow', 3)]

async function setup(props: Record<string, unknown> = {}) {
  vi.resetModules()
  vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co')
  const fake = createFakeSupabase({ weapons })
  vi.doMock('../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  const { default: WeaponPicker } = await import('./WeaponPicker.vue')
  const wrapper = mount(WeaponPicker, { props })
  await flushPromises()
  return { wrapper, fake }
}

type W = Awaited<ReturnType<typeof setup>>['wrapper']
const trigger = (w: W) => w.find('[role="combobox"]')
const rows = (w: W) => w.findAll('[role="option"]')
const chooseType = async (w: W, value: string) => {
  await w.find('select').setValue(value)
  await flushPromises()
}
const openDropdown = async (w: W) => {
  await trigger(w).trigger('click')
  await flushPromises()
}

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => vi.useRealTimers())

describe('WeaponPicker (a select whose dropdown rows show weapon pictures)', () => {
  it('requests nothing, and the weapon select is disabled until a type is chosen', async () => {
    const { wrapper, fake } = await setup()
    expect(fake.queries).toHaveLength(0)
    expect(trigger(wrapper).attributes('disabled')).toBeDefined()
    expect(trigger(wrapper).text()).toContain('Choose a weapon type first')
  })

  it('has no "All" option in the type select', async () => {
    const { wrapper } = await setup()
    expect(wrapper.find('select').findAll('option').map((o) => o.text())).toEqual(['Choose a weapon type', ...WEAPON_TYPES.map((t) => t.label)])
  })

  it('opening the dropdown loads only the chosen type, each row with its picture and rarity', async () => {
    const { wrapper, fake } = await setup()
    await chooseType(wrapper, 'bow')
    expect(fake.queries).toHaveLength(0)
    await openDropdown(wrapper)
    expect(fake.queries[0]?.eq).toEqual({ weapon_type: 'bow' })
    expect(rows(wrapper)).toHaveLength(2)
    expect(rows(wrapper)[0]?.find('img').attributes('src')).toContain('/images/weapons/beta-bow.webp')
    expect(rows(wrapper)[0]?.text()).toContain('Beta Bow')
    expect(rows(wrapper)[0]?.text()).toContain('4★')
    expect(wrapper.text()).not.toContain('Alpha Sword')
  })

  it('lets the player pick any one weapon: emits select, and the closed field shows the pick with its picture', async () => {
    const { wrapper } = await setup()
    await chooseType(wrapper, 'bow')
    await openDropdown(wrapper)
    await rows(wrapper)[1]?.trigger('click')
    const emitted = wrapper.emitted('select')!
    expect((emitted[0]?.[0] as WeaponRecord).id).toBe('gamma-bow')
    expect(wrapper.find('.dropdown').exists()).toBe(false) // single choice closes

    await wrapper.setProps({ selected: weaponFromRow(weapons[2]!) })
    expect(trigger(wrapper).text()).toContain('Gamma Bow')
    expect(trigger(wrapper).find('img').attributes('src')).toContain('/images/weapons/gamma-bow.webp')
  })

  it('searches by name inside the dropdown', async () => {
    const { wrapper, fake } = await setup()
    await chooseType(wrapper, 'bow')
    await openDropdown(wrapper)
    await wrapper.find('.search').setValue('gamma')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(fake.queries[fake.queries.length - 1]).toMatchObject({ eq: { weapon_type: 'bow' }, ilike: { name: '%gamma%' } })
    expect(rows(wrapper)).toHaveLength(1)
  })
})