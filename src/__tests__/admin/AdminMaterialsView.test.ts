// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { FamilyRow } from '../../data/familiesApi'
import { createFakeSupabase } from '../../__tests__/fakeSupabase'

const families: FamilyRow[] = [
  { id: 'mock-gem', name: 'Mock Gem', category: 'gem', tiers: [{ name: 'Sliver', icon: 'materials/a.webp' }, { name: 'Fragment' }] },
  { id: 'mock-boss', name: 'Mock Boss Drop', category: 'boss', tiers: [{ name: 'Mock Boss Drop' }] },
  { id: 'mock-book', name: 'Mock Book', category: 'talent_book', tiers: [{ name: 'Teachings' }] },
]

async function setup(options: Parameters<typeof createFakeSupabase>[0] = {}) {
  vi.resetModules()
  vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co')
  const fake = createFakeSupabase({ families, ...options })
  vi.doMock('../../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  const { default: AdminMaterialsView } = await import('../../views/admin/AdminMaterials.vue')
  const wrapper = mount(AdminMaterialsView)
  await flushPromises()
  return { wrapper, fake }
}

const button = (wrapper: Awaited<ReturnType<typeof setup>>['wrapper'], text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text)!

describe('AdminMaterialsView', () => {
  it('lists families with icons and categories', async () => {
    const { wrapper } = await setup()
    expect(wrapper.findAll('.item')).toHaveLength(3)
    expect(wrapper.text()).toContain('Mock Gem')
    expect(wrapper.text()).toContain('Ascension gem')
    expect(wrapper.find('.icons img').attributes('src')).toBe('https://abc.supabase.co/storage/v1/object/public/images/materials/a.webp')
    expect(wrapper.find('.noicon').exists()).toBe(true) // tiers without an icon get a placeholder
  })

  it('shows a friendly message when there are no families yet', async () => {
    const { wrapper } = await setup({ families: [] })
    expect(wrapper.text()).toContain('No material families yet')
  })

  it('filters by search text and by category', async () => {
    const { wrapper } = await setup()
    await wrapper.find('input[type="text"]').setValue('boss')
    expect(wrapper.findAll('.item')).toHaveLength(1)
    await wrapper.find('input[type="text"]').setValue('')
    await wrapper.find('select').setValue('talent_book')
    expect(wrapper.findAll('.item')).toHaveLength(1)
    expect(wrapper.text()).toContain('Mock Book')
    await wrapper.find('input[type="text"]').setValue('zzz')
    await wrapper.find('select').setValue('')
    expect(wrapper.text()).toContain('Nothing matches')
  })

  it('opens the form for a new family and for editing', async () => {
    const { wrapper } = await setup()
    await button(wrapper, 'New family').trigger('click')
    expect(wrapper.text()).toContain('New material family')
    await button(wrapper, 'Cancel').trigger('click')
    expect(wrapper.text()).not.toContain('New material family')

    await wrapper.findAll('.item')[0].findAll('button')[0].trigger('click')
    expect(wrapper.text()).toContain('Edit Mock Gem') // the first row's Edit button opens that family
  })

  it('adds a newly created family to the list without reloading', async () => {
    const { wrapper } = await setup()
    await button(wrapper, 'New family').trigger('click')
    const inputs = wrapper.findAll('form input[type="text"]')
    await inputs[0].setValue('Zeta Boss')
    await wrapper.find('form select').setValue('boss')
    await wrapper.findAll('form input[type="text"]')[1].setValue('Zeta Boss Drop')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.findAll('.item')).toHaveLength(4)
    expect(wrapper.text()).toContain('Zeta Boss')
    expect(wrapper.text()).not.toContain('New material family') // form closed
  })

  it('deletes with a two-step confirmation', async () => {
    const { wrapper, fake } = await setup()
    const first = () => wrapper.findAll('.item')[0]
    await first().findAll('button')[1].trigger('click')
    expect(first().text()).toContain('Sure?')
    expect(fake.rows).toHaveLength(3) // nothing deleted yet
    await first().findAll('button')[1].trigger('click')
    await flushPromises()
    expect(fake.rows).toHaveLength(2)
    expect(wrapper.findAll('.item')).toHaveLength(2)
  })

  it('explains why a family in use cannot be deleted', async () => {
    const { wrapper, fake } = await setup({ inUse: ['mock-gem', 'mock-boss', 'mock-book'] })
    const first = () => wrapper.findAll('.item')[0]
    await first().findAll('button')[1].trigger('click')
    await first().findAll('button')[1].trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').text()).toContain('still used by a character or weapon')
    expect(fake.rows).toHaveLength(3)
    expect(wrapper.findAll('.item')).toHaveLength(3)
  })
})