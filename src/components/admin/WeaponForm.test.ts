// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { FamilyRow } from '../../data/familiesApi'
import { createFakeSupabase } from '../../__tests__/fakeSupabase'

const families: FamilyRow[] = [
  { id: 'dom', name: 'Domain Mats', category: 'weapon_domain', tiers: [{ name: 'T1' }, { name: 'T2' }, { name: 'T3' }, { name: 'T4' }] },
  { id: 'elite', name: 'Elite Mats', category: 'elite_drop', tiers: [{ name: 'E1' }] },
  { id: 'common', name: 'Common Mats', category: 'common_drop', tiers: [{ name: 'C1' }] },
]

async function setup(props: Record<string, unknown> = {}) {
  vi.resetModules()
  const fake = createFakeSupabase({ families })
  vi.doMock('../../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  const { default: WeaponForm } = await import('./WeaponForm.vue')
  return { fake, wrapper: mount(WeaponForm, { props: { existingIds: [], ...props } }) }
}

type W = Awaited<ReturnType<typeof setup>>['wrapper']
const selectByLabel = (wrapper: W, label: string) =>
  wrapper.findAll('label.field').find((l) => l.text().startsWith(label))!.find('select')

describe('WeaponForm', () => {
  it('offers 3-, 4- and 5-star rarities', async () => {
    const { wrapper } = await setup()
    expect(selectByLabel(wrapper, 'Rarity').findAll('option').map((o) => o.text())).toEqual(['5★', '4★', '3★'])
  })

  it('creates a weapon, choosing materials from the pickers (each loads only its own category)', async () => {
    const { wrapper, fake } = await setup()
    expect(fake.queries).toHaveLength(0)
    await wrapper.find('input[type="text"]').setValue('Mock Sword')
    await selectByLabel(wrapper, 'Type').setValue('sword')
    await selectByLabel(wrapper, 'Rarity').setValue('3')

    const picker = wrapper.findAllComponents({ name: 'FamilyPicker' }).find((c) => c.props('label') === 'Domain material')!
    await picker.find('[role="combobox"]').trigger('click')
    await flushPromises()
    expect(fake.queries.map((q) => q.eq.category)).toEqual(['weapon_domain'])
    await picker.findAll('[role="option"]')[1]?.trigger('click') // [0] is the "Not set" row

    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(fake.tables.weapons?.[0]).toMatchObject({
      id: 'mock-sword',
      weapon_type: 'sword',
      rarity: 3,
      domain_family_id: 'dom',
      elite_family_id: null,
    })
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })

  it('needs a weapon type', async () => {
    const { wrapper } = await setup()
    await wrapper.find('input[type="text"]').setValue('Mock Sword')
    expect(wrapper.text()).toContain('Choose a weapon type.')
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined()
  })

  it('asks the parent for a new family for the right slot', async () => {
    const { wrapper } = await setup()
    const slot = wrapper.findAllComponents({ name: 'FamilyPicker' }).find((c) => c.props('label') === 'Elite enemy drop')!
    await slot.findAll('button').find((b) => b.text() === '+ New family')!.trigger('click')
    expect(wrapper.emitted('new-family')![0]).toEqual(['elite'])
  })
})