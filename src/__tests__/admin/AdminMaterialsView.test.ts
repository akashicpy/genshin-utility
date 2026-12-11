// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FamilyRow } from '../../data/familiesApi'
import { CATEGORIES } from '../../domain/categories'
import { createFakeSupabase } from '../fakeSupabase'

const gem = (i: number): FamilyRow => ({
  id: `gem-${String(i).padStart(3, '0')}`,
  name: `Gem ${String(i).padStart(3, '0')}`,
  category: 'gem',
  tiers: i === 0 ? [{ name: 'Sliver', icon: 'materials/a.webp' }, { name: 'Fragment' }] : [{ name: 'Sliver' }],
})
const gems = Array.from({ length: 120 }, (_, i) => gem(i))
const boss: FamilyRow = { id: 'boss-1', name: 'Boss One', category: 'boss', tiers: [{ name: 'Boss One' }] }

async function setup(options: Parameters<typeof createFakeSupabase>[0] = {}) {
  vi.resetModules()
  vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co')
  const fake = createFakeSupabase({ families: [...gems, boss], ...options })
  vi.doMock('../../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  const { default: AdminMaterialsView } = await import('../../views/admin/AdminMaterials.vue')
  const wrapper = mount(AdminMaterialsView)
  await flushPromises()
  return { wrapper, fake }
}

type W = Awaited<ReturnType<typeof setup>>['wrapper']
const button = (w: W, text: string) => w.findAll('button').find((b) => b.text() === text)!
const categorySelect = (w: W) => w.find('.toolbar select')
const searchBox = (w: W) => w.find('.toolbar input[type="text"]')

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => vi.useRealTimers())

describe('AdminMaterialsView', () => {
  it('shows nothing and asks for no data until a category is chosen', async () => {
    const { wrapper, fake } = await setup()
    expect(fake.queries).toHaveLength(0)
    expect(wrapper.findAll('.item')).toHaveLength(0)
    expect(wrapper.text()).toContain('Choose a category to see its materials')
    expect(searchBox(wrapper).attributes('disabled')).toBeDefined()
  })

  it('has no "All" option: only a placeholder and the real categories', async () => {
    const { wrapper } = await setup()
    const labels = categorySelect(wrapper).findAll('option').map((o) => o.text())
    expect(labels[0]).toBe('Choose a category')
    expect(labels.slice(1)).toEqual(CATEGORIES.map((c) => c.label))
    expect(labels.join(' ')).not.toMatch(/\ball\b/i)
  })

  it('choosing a category loads only that category, one page', async () => {
    const { wrapper, fake } = await setup()
    await categorySelect(wrapper).setValue('gem')
    await flushPromises()
    expect(fake.queries).toHaveLength(1)
    expect(fake.queries[0]).toMatchObject({ eq: { category: 'gem' }, range: [0, 50] })
    expect(wrapper.findAll('.item')).toHaveLength(50)
    expect(wrapper.text()).not.toContain('Boss One')
    expect(wrapper.find('.icons img').attributes('src')).toBe('https://abc.supabase.co/storage/v1/object/public/images/materials/a.webp')
    expect(wrapper.find('.noicon').exists()).toBe(true) // tiers without an icon get a placeholder
  })

  it('"Load more" pages through the rest, then disappears', async () => {
    const { wrapper } = await setup()
    await categorySelect(wrapper).setValue('gem')
    await flushPromises()
    await button(wrapper, 'Load more').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.item')).toHaveLength(100)
    await button(wrapper, 'Load more').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.item')).toHaveLength(120)
    expect(wrapper.findAll('button').some((b) => b.text() === 'Load more')).toBe(false)
  })

  it('searches on the server within the chosen category, after a pause in typing', async () => {
    const { wrapper, fake } = await setup()
    await categorySelect(wrapper).setValue('gem')
    await flushPromises()
    await searchBox(wrapper).setValue('gem 07')
    await vi.advanceTimersByTimeAsync(299)
    expect(fake.queries).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    await flushPromises()
    expect(fake.queries).toHaveLength(2)
    expect(fake.queries[1]).toMatchObject({ eq: { category: 'gem' }, ilike: { name: '%gem 07%' } })
    expect(wrapper.findAll('.item')).toHaveLength(10) // Gem 070 .. Gem 079
  })

  it('shows helpful empty states', async () => {
    const { wrapper } = await setup({ families: [] })
    await categorySelect(wrapper).setValue('boss')
    await flushPromises()
    expect(wrapper.text()).toContain('No families in this category yet')
    await searchBox(wrapper).setValue('zzz')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(wrapper.text()).toContain('Nothing matches that search')
  })

  it('switching category replaces the list', async () => {
    const { wrapper } = await setup()
    await categorySelect(wrapper).setValue('gem')
    await flushPromises()
    await categorySelect(wrapper).setValue('boss')
    await flushPromises()
    expect(wrapper.findAll('.item')).toHaveLength(1)
    expect(wrapper.text()).toContain('Boss One')
  })

  it('opens the form for a new family and for editing', async () => {
    const { wrapper } = await setup()
    await button(wrapper, 'New family').trigger('click')
    expect(wrapper.find('form').exists()).toBe(true)
    await button(wrapper, 'Cancel').trigger('click')
    expect(wrapper.find('form').exists()).toBe(false)

    await categorySelect(wrapper).setValue('boss')
    await flushPromises()
    await wrapper.findAll('.item')[0].findAll('button')[0].trigger('click')
    expect(wrapper.text()).toContain('Edit Boss One')
  })

  it('creating a family in another category jumps to that category so you can see it', async () => {
    const { wrapper, fake } = await setup()
    await categorySelect(wrapper).setValue('gem')
    await flushPromises()
    await button(wrapper, 'New family').trigger('click')
    const form = wrapper.find('form')
    await form.find('input[type="text"]').setValue('Zeta Boss')
    await form.find('select').setValue('boss')
    await form.findAll('input[type="text"]')[1].setValue('Zeta Boss Drop')
    await form.trigger('submit')
    await flushPromises()
    expect(fake.tables.material_families.some((f) => f.id === 'zeta-boss')).toBe(true)
    expect((categorySelect(wrapper).element as HTMLSelectElement).value).toBe('boss')
    expect(wrapper.text()).toContain('Zeta Boss')
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('deletes with a two-step confirmation', async () => {
    const { wrapper, fake } = await setup()
    await categorySelect(wrapper).setValue('boss')
    await flushPromises()
    const first = () => wrapper.findAll('.item')[0]
    await first().findAll('button')[1].trigger('click')
    expect(first().text()).toContain('Sure?')
    expect(fake.tables.material_families).toHaveLength(121)
    await first().findAll('button')[1].trigger('click')
    await flushPromises()
    expect(fake.tables.material_families).toHaveLength(120)
    expect(wrapper.findAll('.item')).toHaveLength(0)
  })

  it('explains why a family in use cannot be deleted', async () => {
    const { wrapper, fake } = await setup({ inUse: ['boss-1'] })
    await categorySelect(wrapper).setValue('boss')
    await flushPromises()
    const first = () => wrapper.findAll('.item')[0]
    await first().findAll('button')[1].trigger('click')
    await first().findAll('button')[1].trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').text()).toContain('still used by a character or weapon')
    expect(fake.tables.material_families).toHaveLength(121)
    expect(wrapper.findAll('.item')).toHaveLength(1)
  })
})