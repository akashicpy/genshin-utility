// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { FamilyRow } from '../data/familiesApi'
import { characterToRow } from '../data/charactersApi'
import { createFakeSupabase } from './fakeSupabase'

const families: FamilyRow[] = [{ id: 'mock-boss', name: 'Mock Boss', category: 'boss', tiers: [{ name: 'Boss' }] }]
const characters = [
  characterToRow({ id: 'ayaka-mock', name: 'Alpha Mock', element: 'cryo', rarity: 5, imagePath: 'characters/a.webp', releaseVersion: '5.4', families: {} }),
  characterToRow({ id: 'bravo-mock', name: 'Bravo Mock', element: 'pyro', rarity: 4, imagePath: null, releaseVersion: '', families: {} }),
]

async function setup(options: Parameters<typeof createFakeSupabase>[0] = {}) {
  vi.resetModules()
  vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co')
  const fake = createFakeSupabase({ families, characters, ...options })
  vi.doMock('../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  const { default: View } = await import('../views/admin/AdminCharacters.vue')
  const wrapper = mount(View)
  await flushPromises()
  return { wrapper, fake }
}

type W = Awaited<ReturnType<typeof setup>>['wrapper']
const button = (w: W, text: string) => w.findAll('button').find((b) => b.text() === text)!
const selectByLabel = (w: W, label: string) => w.findAll('label.field').find((l) => l.text().startsWith(label))!.find('select')

describe('AdminCharactersView', () => {
  it('lists characters with thumbnails, element, rarity and version', async () => {
    const { wrapper } = await setup()
    expect(wrapper.findAll('.item')).toHaveLength(2)
    const first = wrapper.findAll('.item')[0]
    if (!first) throw new Error('No first item found')
    expect(first.text()).toContain('Alpha Mock')
    expect(first.text()).toContain('Cryo')
    expect(first.text()).toContain('5★')
    expect(first.text()).toContain('v5.4')
    expect(first.find('img').attributes('src')).toContain('/storage/v1/object/public/images/characters/a.webp')
    expect(wrapper.findAll('.item')[1]?.find('img').exists()).toBe(false)
  })

  it('filters by name and by element', async () => {
    const { wrapper } = await setup()
    await wrapper.find('.toolbar input[type="text"]').setValue('bravo')
    expect(wrapper.findAll('.item')).toHaveLength(1)
    await wrapper.find('.toolbar input[type="text"]').setValue('')
    await selectByLabel(wrapper, 'Element').setValue('cryo')
    expect(wrapper.findAll('.item')).toHaveLength(1)
    expect(wrapper.text()).toContain('Alpha Mock')
  })

  it('creates a new family from the character form and selects it automatically', async () => {
    const { wrapper, fake } = await setup({ characters: [] })
    await button(wrapper, 'New character').trigger('click')
    expect(wrapper.find('form').exists()).toBe(true) // the character form opened

    // the gem select has no families yet, so use the shortcut
    const gemSlot = wrapper.findAllComponents({ name: 'FamilySelect' }).find((c) => c.props('label') === 'Ascension gem')!
    await gemSlot.find('button').trigger('click')
    expect(wrapper.text()).toContain('New material family')

    // the category is locked to "Ascension gem", with its 4 tier rows already showing
    const familyCard = wrapper.findAll('section').find((s) => s.text().includes('New material family'))!
    expect(familyCard.find('select').attributes('disabled')).toBeDefined()
    expect((familyCard.find('select').element as HTMLSelectElement).value).toBe('gem')
    expect(familyCard.findAll('.tier')).toHaveLength(4)

    const inputs = familyCard.findAll('input[type="text"]')
    await inputs[0]?.setValue('Mock Gem')
    const tiers = familyCard.findAll('.tier input[type="text"]')
    for (const [i, n] of ['A', 'B', 'C', 'D'].entries()) await tiers[i]?.setValue(`Gem ${n}`)
    await familyCard.find('form').trigger('submit')
    await flushPromises()

    expect(fake.tables.material_families?.some((f) => f.id === 'mock-gem')).toBe(true)
    expect(wrapper.text()).not.toContain('New material family') // panel closed
    const gemSelect = selectByLabel(wrapper, 'Ascension gem').element as HTMLSelectElement
    expect(gemSelect.value).toBe('mock-gem') // selected for the user

    // finish the character
    const characterCard = wrapper.findAll('section').find((s) => s.find('h2')?.text() === 'New character')!
    await characterCard.find('input[type="text"]').setValue('Zed Mock')
    await selectByLabel(wrapper, 'Element').setValue('geo')
    await characterCard.find('form').trigger('submit')
    await flushPromises()

    expect(fake.tables.characters?.[0]).toMatchObject({ id: 'zed-mock', element: 'geo', gem_family_id: 'mock-gem' })
    expect(wrapper.findAll('.item')).toHaveLength(1)
    expect(wrapper.find('form').exists()).toBe(false) // form closed
  })

  it('opens an existing character for editing', async () => {
    const { wrapper } = await setup()
    await wrapper.findAll('.item')[0]?.findAll('button')[0]?.trigger('click')
    expect(wrapper.text()).toContain('Edit Alpha Mock')
  })

  it('deletes with a two-step confirmation', async () => {
    const { wrapper, fake } = await setup()
    const first = () => wrapper.findAll('.item')[0]
    await first()?.findAll('button')[1]?.trigger('click')
    expect(first()?.text()).toContain('Sure?')
    expect(fake.tables.characters).toHaveLength(2)
    await first()?.findAll('button')[1]?.trigger('click')
    await flushPromises()
    expect(fake.tables.characters).toHaveLength(1)
    expect(fake.removed).toEqual(['characters/a.webp'])
  })

  it('shows a friendly message when there are no characters', async () => {
    const { wrapper } = await setup({ characters: [] })
    expect(wrapper.text()).toContain('No characters yet')
  })
})