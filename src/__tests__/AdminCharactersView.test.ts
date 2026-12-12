// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { characterToRow } from '../data/charactersApi'
import type { CharacterRecord } from '../data/charactersApi'
import { ELEMENTS } from '../domain/gameData'
import { createFakeSupabase } from './fakeSupabase'

const make = (id: string, name: string, element: CharacterRecord['element'], overrides: Partial<CharacterRecord> = {}) =>
  characterToRow({ id, name, element, rarity: 5, imagePath: null, releaseVersion: '', families: {}, ...overrides })

const characters = [
  make('alpha', 'Alpha Mock', 'cryo', { imagePath: 'characters/a.webp', releaseVersion: '5.4' }),
  make('bravo', 'Bravo Mock', 'cryo', { rarity: 4 }),
  make('charlie', 'Charlie Mock', 'pyro'),
  ...Array.from({ length: 60 }, (_, i) => make(`geo-${String(i).padStart(3, '0')}`, `Geo ${String(i).padStart(3, '0')}`, 'geo')),
]

async function setup(options: Parameters<typeof createFakeSupabase>[0] = {}) {
  vi.resetModules()
  vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co')
  const fake = createFakeSupabase({ characters, ...options })
  vi.doMock('../../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  const { default: View } = await import('../views/admin/AdminCharacters.vue')
  const wrapper = mount(View)
  await flushPromises()
  return { wrapper, fake }
}

type W = Awaited<ReturnType<typeof setup>>['wrapper']
const button = (w: W, text: string) => w.findAll('button').find((b) => b.text() === text)!
const elementSelect = (w: W) => w.find('.toolbar select')
const picker = (w: W, label: string) => w.findAllComponents({ name: 'FamilyPicker' }).find((c) => c.props('label') === label)!

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => vi.useRealTimers())

describe('AdminCharactersView', () => {
  it('shows nothing and requests nothing until an element is chosen', async () => {
    const { wrapper, fake } = await setup()
    expect(fake.queries).toHaveLength(0)
    expect(wrapper.findAll('.item')).toHaveLength(0)
    expect(wrapper.text()).toContain('Choose an element to see its characters')
  })

  it('has no "All" option', async () => {
    const { wrapper } = await setup()
    const labels = elementSelect(wrapper).findAll('option').map((o) => o.text())
    expect(labels).toEqual(['Choose an element', ...ELEMENTS.map((e) => e.label)])
  })

  it('choosing an element loads only that element, with thumbnail and chips', async () => {
    const { wrapper, fake } = await setup()
    await elementSelect(wrapper).setValue('cryo')
    await flushPromises()
    expect(fake.queries).toHaveLength(1)
    expect(fake.queries[0]).toMatchObject({ table: 'characters', eq: { element: 'cryo' }, range: [0, 50] })
    expect(wrapper.findAll('.item')).toHaveLength(2)
    const first = wrapper.findAll('.item')[0]
    expect(first?.text()).toContain('Alpha Mock')
    expect(first?.text()).toContain('5★')
    expect(first?.text()).toContain('v5.4')
    expect(first?.find('img')?.attributes('src')).toContain('/storage/v1/object/public/images/characters/a.webp')
    expect(wrapper.text()).not.toContain('Charlie Mock') // a pyro character
  })

  it('pages through a large element 50 at a time', async () => {
    const { wrapper } = await setup()
    await elementSelect(wrapper).setValue('geo')
    await flushPromises()
    expect(wrapper.findAll('.item')).toHaveLength(50)
    await button(wrapper, 'Load more').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.item')).toHaveLength(60)
    expect(wrapper.findAll('button').some((b) => b.text() === 'Load more')).toBe(false)
  })

  it('searches within the chosen element on the server', async () => {
    const { wrapper, fake } = await setup()
    await elementSelect(wrapper).setValue('cryo')
    await flushPromises()
    await wrapper.find('.toolbar input[type="text"]').setValue('bravo')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(fake.queries[1]).toMatchObject({ eq: { element: 'cryo' }, ilike: { name: '%bravo%' } })
    expect(wrapper.findAll('.item')).toHaveLength(1)
  })

  it('opening the form loads no materials; a new family from the shortcut is selected automatically with no extra lookup', async () => {
    const { wrapper, fake } = await setup()
    await button(wrapper, 'New character').trigger('click')
    expect(wrapper.find('form').exists()).toBe(true)
    expect(fake.queries).toHaveLength(0) // opening the form fetched nothing

    await button(picker(wrapper, 'Ascension gem') as never, '+ New family').trigger('click')
    const familyCard = wrapper.findAll('section').find((s) => s.find('h2')?.text() === 'New material family')!
    // category locked to the slot's category, with its 4 tier rows ready
    expect(familyCard.find('select').attributes('disabled')).toBeDefined()
    expect((familyCard.find('select').element as HTMLSelectElement).value).toBe('gem')
    expect(familyCard.findAll('.tier')).toHaveLength(4)

    await familyCard.find('input[type="text"]').setValue('Mock Gem')
    const tiers = familyCard.findAll('.tier input[type="text"]')
    for (const [i, n] of ['A', 'B', 'C', 'D'].entries()) await tiers[i]?.setValue(`Gem ${n}`)
    await familyCard.find('form').trigger('submit')
    await flushPromises()

    expect(fake.tables.material_families?.some((f: any) => f.id === 'mock-gem')).toBe(true)
    expect(wrapper.findAll('section').some((s) => s.find('h2')?.text() === 'New material family')).toBe(false) // panel closed
    expect(picker(wrapper, 'Ascension gem').text()).toContain('Mock Gem') // selected for you
    expect(fake.queries).toHaveLength(0) // ...without any lookup: it was remembered when saved

    // finish the character
    const characterCard = wrapper.findAll('section').find((s) => s.find('h2')?.text() === 'New character')!
    await characterCard.find('input[type="text"]').setValue('Zed Mock')
    await characterCard.findAll('label.field').find((l) => l.text().startsWith('Element'))!.find('select').setValue('dendro')
    await characterCard.find('form').trigger('submit')
    await flushPromises()

    expect(fake.tables.characters?.find((c: any) => c.id === 'zed-mock')).toMatchObject({ element: 'dendro', gem_family_id: 'mock-gem' })
    expect(wrapper.find('form').exists()).toBe(false) // form closed
    // the list jumped to the new character's element and shows it
    expect((elementSelect(wrapper).element as HTMLSelectElement).value).toBe('dendro')
    expect(wrapper.text()).toContain('Zed Mock')
  })

  it('opens an existing character for editing', async () => {
    const { wrapper } = await setup()
    await elementSelect(wrapper).setValue('cryo')
    await flushPromises()
    await wrapper.findAll('.item')[0]?.findAll('button')[0]?.trigger('click')
    expect(wrapper.text()).toContain('Edit Alpha Mock')
  })

  it('deletes with a two-step confirmation', async () => {
    const { wrapper, fake } = await setup()
    await elementSelect(wrapper).setValue('cryo')
    await flushPromises()
    const first = () => wrapper.findAll('.item')[0]
    await first()?.findAll('button')[1]?.trigger('click')
    expect(first()?.text()).toContain('Sure?')
    expect(fake.tables.characters).toHaveLength(63)
    await first()?.findAll('button')[1]?.trigger('click')
    await flushPromises()
    expect(fake.tables.characters).toHaveLength(62)
    expect(fake.removed).toEqual(['characters/a.webp'])
    expect(wrapper.findAll('.item')).toHaveLength(1)
  })

  it('shows a friendly message for an element with no characters', async () => {
    const { wrapper } = await setup()
    await elementSelect(wrapper).setValue('hydro')
    await flushPromises()
    expect(wrapper.text()).toContain('No characters of this element yet')
  })
})