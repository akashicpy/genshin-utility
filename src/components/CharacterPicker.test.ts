// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { characterToRow } from '../data/charactersApi'
import type { CharacterRecord } from '../data/charactersApi'
import { ELEMENTS } from '../domain/gameData'
import { createFakeSupabase } from '../__tests__/fakeSupabase'

const make = (id: string, name: string, element: CharacterRecord['element'], imagePath: string | null = `characters/${id}.webp`) =>
  characterToRow({ id, name, element, rarity: 5, imagePath, releaseVersion: '', families: {} })

const characters = [
  make('ayaka', 'Mock Ayaka', 'cryo'),
  make('blank', 'Mock Blank', 'cryo', null),
  make('hu', 'Mock Hu', 'pyro'),
  ...Array.from({ length: 60 }, (_, i) => make(`geo-${String(i).padStart(3, '0')}`, `Geo ${String(i).padStart(3, '0')}`, 'geo')),
]

async function setup(props: Record<string, unknown> = {}) {
  vi.resetModules()
  vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co')
  const fake = createFakeSupabase({ characters })
  vi.doMock('../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  const { default: CharacterPicker } = await import('./CharacterPicker.vue')
  const wrapper = mount(CharacterPicker, { props })
  await flushPromises()
  return { wrapper, fake }
}

type W = Awaited<ReturnType<typeof setup>>['wrapper']
const elementSelect = (w: W) => w.find('select')
const trigger = (w: W) => w.find('[role="combobox"]')
const rows = (w: W) => w.findAll('[role="option"]')
const chooseElement = async (w: W, value: string) => {
  await elementSelect(w).setValue(value)
  await flushPromises()
}
const openDropdown = async (w: W) => {
  await trigger(w).trigger('click')
  await flushPromises()
}

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => vi.useRealTimers())

describe('CharacterPicker (a select whose dropdown rows show portraits)', () => {
  it('requests nothing, and the character select is disabled until an element is chosen', async () => {
    const { wrapper, fake } = await setup()
    expect(fake.queries).toHaveLength(0)
    expect(trigger(wrapper).attributes('disabled')).toBeDefined()
    expect(trigger(wrapper).text()).toContain('Choose an element first')
  })

  it('has no "All" option in the element select', async () => {
    const { wrapper } = await setup()
    expect(elementSelect(wrapper).findAll('option').map((o) => o.text())).toEqual(['Choose an element', ...ELEMENTS.map((e) => e.label)])
  })

  it('choosing an element still loads nothing: only opening the dropdown does', async () => {
    const { wrapper, fake } = await setup()
    await chooseElement(wrapper, 'cryo')
    expect(fake.queries).toHaveLength(0)
    expect(trigger(wrapper).attributes('disabled')).toBeUndefined()
    await openDropdown(wrapper)
    expect(fake.queries).toHaveLength(1)
    expect(fake.queries[0]?.eq).toEqual({ element: 'cryo' })
  })

  it('the dropdown shows each portrait next to the name, for the chosen element only', async () => {
    const { wrapper } = await setup()
    await chooseElement(wrapper, 'cryo')
    await openDropdown(wrapper)
    expect(rows(wrapper)).toHaveLength(2)
    expect(rows(wrapper)[0]?.find('img').attributes('src')).toBe('https://abc.supabase.co/storage/v1/object/public/images/characters/ayaka.webp')
    expect(rows(wrapper)[0]?.text()).toContain('Mock Ayaka')
    expect(rows(wrapper)[0]?.text()).toContain('5★')
    expect(rows(wrapper)[1]?.find('.noimg').exists()).toBe(true) // no portrait uploaded yet
    expect(wrapper.text()).not.toContain('Mock Hu')
  })

  it('marks characters already chosen, emits a toggle on click, and stays open for more', async () => {
    const { wrapper } = await setup({ selectedIds: ['ayaka'] })
    await chooseElement(wrapper, 'cryo')
    await openDropdown(wrapper)
    expect(rows(wrapper)[0]?.classes()).toContain('selected')
    expect(trigger(wrapper).find('.count').text()).toBe('1')
    await rows(wrapper)[1]?.trigger('click')
    const emitted = wrapper.emitted('toggle')!
    expect(emitted).toHaveLength(1)
    expect((emitted[0]?.[0] as CharacterRecord).id).toBe('blank')
    expect(wrapper.find('.dropdown').exists()).toBe(true)
  })

  it('pages 50 at a time, and searches inside the dropdown', async () => {
    const { wrapper, fake } = await setup()
    await chooseElement(wrapper, 'geo')
    await openDropdown(wrapper)
    expect(rows(wrapper)).toHaveLength(50)
    await wrapper.findAll('button').find((b) => b.text() === 'Load more')!.trigger('click')
    await flushPromises()
    expect(rows(wrapper)).toHaveLength(60)

    await wrapper.find('.search').setValue('geo 042')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(fake.queries[fake.queries.length - 1]).toMatchObject({ eq: { element: 'geo' }, ilike: { name: '%geo 042%' } })
    expect(rows(wrapper)).toHaveLength(1)
  })

  it('tells the player when an element has no characters yet', async () => {
    const { wrapper } = await setup()
    await chooseElement(wrapper, 'hydro')
    await openDropdown(wrapper)
    expect(wrapper.text()).toContain('No characters of this element yet')
  })

  it('switching element while open reloads for the new element', async () => {
    const { wrapper, fake } = await setup()
    await chooseElement(wrapper, 'cryo')
    await openDropdown(wrapper)
    await chooseElement(wrapper, 'pyro')
    expect(fake.queries[fake.queries.length - 1]?.eq).toEqual({ element: 'pyro' })
    expect(wrapper.text()).toContain('Mock Hu')
  })
})