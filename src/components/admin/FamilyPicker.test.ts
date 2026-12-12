// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FamilyRow } from '../../data/familiesApi'
import { createFakeSupabase } from '../../__tests__/fakeSupabase'

const gem = (i: number): FamilyRow => ({
  id: `gem-${String(i).padStart(3, '0')}`,
  name: `Gem ${String(i).padStart(3, '0')}`,
  category: 'gem' as const,
  tiers: [{ name: 'Sliver', icon: `materials/g${i}.webp` }],
})
const gems = Array.from({ length: 120 }, (_, i) => gem(i))
const boss: FamilyRow = { id: 'boss-1', name: 'Boss One', category: 'boss' as const, tiers: [{ name: 'Boss One' }] }

async function setup(props: Record<string, unknown> = {}) {
  vi.resetModules()
  vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co')
  const fake = createFakeSupabase({ families: [...gems, boss] })
  vi.doMock('../../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  const { default: FamilyPicker } = await import('./FamilyPicker.vue')
  const wrapper = mount(FamilyPicker, {
    props: {
      label: 'Ascension gem',
      category: 'gem' as const,
      modelValue: '',
      'onUpdate:modelValue': (v: string) => wrapper.setProps({ modelValue: v }),
      ...props,
    },
  })
  await flushPromises()
  return { wrapper, fake }
}

type W = Awaited<ReturnType<typeof setup>>['wrapper']
const trigger = (w: W) => w.find('[role="combobox"]')
const rows = (w: W) => w.findAll('[role="option"]')
const names = (w: W) => w.findAll('[role="option"] .name').map((n) => n.text())
const openDropdown = async (w: W) => {
  await trigger(w).trigger('click')
  await flushPromises()
}

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => vi.useRealTimers())

describe('FamilyPicker (a select whose dropdown rows have pictures)', () => {
  it('is a closed select that makes no request until it is opened', async () => {
    const { wrapper, fake } = await setup()
    expect(fake.queries).toHaveLength(0)
    expect(trigger(wrapper).text()).toContain('Not set')
    expect(rows(wrapper)).toHaveLength(0)
  })

  it('only looks up the one family that is already selected, and shows its icon in the field', async () => {
    const { wrapper, fake } = await setup({ modelValue: 'gem-007' })
    expect(fake.queries).toHaveLength(1)
    expect(fake.queries[0]?.in).toEqual({ id: ['gem-007'] })
    expect(trigger(wrapper).text()).toContain('Gem 007')
    expect(trigger(wrapper).find('img').attributes('src')).toContain('/images/materials/g7.webp')
  })

  it('opening loads just the first 50 of THIS category, each row with its icon', async () => {
    const { wrapper, fake } = await setup()
    await openDropdown(wrapper)
    expect(fake.queries).toHaveLength(1)
    expect(fake.queries[0]).toMatchObject({ eq: { category: 'gem' }, range: [0, 50] })
    expect(rows(wrapper)).toHaveLength(51) // "Not set" + 50 families
    expect(names(wrapper).slice(0, 3)).toEqual(['Not set', 'Gem 000', 'Gem 001'])
    expect(rows(wrapper)[1]?.find('img').attributes('src')).toContain('/images/materials/g0.webp')
    expect(wrapper.text()).not.toContain('Boss One')
    expect(wrapper.text()).not.toMatch(/\bAll\b/)
  })

  it('"Load more" fetches the next 50, then disappears', async () => {
    const { wrapper, fake } = await setup()
    await openDropdown(wrapper)
    await wrapper.findAll('button').find((b) => b.text() === 'Load more')!.trigger('click')
    await flushPromises()
    expect(rows(wrapper)).toHaveLength(101)
    expect(fake.queries[1]?.range).toEqual([50, 100])
    await wrapper.findAll('button').find((b) => b.text() === 'Load more')!.trigger('click')
    await flushPromises()
    expect(rows(wrapper)).toHaveLength(121)
    expect(wrapper.findAll('button').some((b) => b.text() === 'Load more')).toBe(false)
  })

  it('searches on the server from the box inside the dropdown, after a pause in typing', async () => {
    const { wrapper, fake } = await setup()
    await openDropdown(wrapper)
    await wrapper.find('.search').setValue('gem 042')
    expect(fake.queries).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(fake.queries).toHaveLength(2)
    expect(fake.queries[1]?.ilike).toEqual({ name: '%gem 042%' })
    expect(names(wrapper)).toEqual(['Not set', 'Gem 042'])
  })

  it('choosing a row selects that family and closes the dropdown', async () => {
    const { wrapper } = await setup()
    await openDropdown(wrapper)
    await rows(wrapper)[4]?.trigger('click') // [0] is "Not set"
    expect(wrapper.props('modelValue')).toBe('gem-003')
    expect(wrapper.find('.dropdown').exists()).toBe(false)
    expect(trigger(wrapper).text()).toContain('Gem 003')
  })

  it('the "Not set" row clears the choice', async () => {
    const { wrapper } = await setup({ modelValue: 'gem-001' })
    await openDropdown(wrapper)
    expect(rows(wrapper).find((r) => r.classes().includes('selected'))!.text()).toContain('Gem 001')
    await rows(wrapper)[0]?.trigger('click')
    expect(wrapper.props('modelValue')).toBe('')
    expect(trigger(wrapper).text()).toContain('Not set')
  })

  it('says so when a category has no families, or a search finds nothing', async () => {
    const { wrapper } = await setup({ category: 'weekly_boss' })
    await openDropdown(wrapper)
    expect(wrapper.text()).toContain('No weekly boss drop families yet')
    await wrapper.find('.search').setValue('zzz')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(wrapper.text()).toContain('Nothing matches that search')
  })

  it('emits "new" from the shortcut button next to the select', async () => {
    const { wrapper } = await setup()
    await wrapper.findAll('button').find((b) => b.text() === '+ New family')!.trigger('click')
    expect(wrapper.emitted('new')).toHaveLength(1)
  })

  it('closing makes no request, and reopening loads again from the start', async () => {
    const { wrapper, fake } = await setup()
    await openDropdown(wrapper)
    await trigger(wrapper).trigger('click') // close
    await flushPromises()
    expect(fake.queries).toHaveLength(1)
    await openDropdown(wrapper)
    expect(fake.queries).toHaveLength(2)
    expect(fake.queries[1]?.range).toEqual([0, 50])
  })
})