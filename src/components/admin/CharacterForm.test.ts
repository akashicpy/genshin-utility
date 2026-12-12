// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FamilyRow } from '../../data/familiesApi'
import { createFakeSupabase } from '../../__tests__/fakeSupabase'

const families: FamilyRow[] = [
  { id: 'mock-gem', name: 'Mock Gem', category: 'gem', tiers: [{ name: 'Sliver' }] },
  { id: 'mock-boss', name: 'Mock Boss', category: 'boss', tiers: [{ name: 'Boss' }] },
]
const optimize = vi.fn(async () => new Blob(['img'], { type: 'image/webp' }))

async function setup(props: Record<string, unknown> = {}, fakeOptions = {}) {
  vi.resetModules()
  const fake = createFakeSupabase({ families, ...fakeOptions })
  vi.doMock('../../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  vi.doMock('../../lib/imageOptimizer', () => ({ PORTRAIT_SIZE: 512, ICON_SIZE: 128, WEAPON_SIZE: 256, optimizeImage: optimize }))
  const { default: CharacterForm } = await import('./CharacterForm.vue')
  const wrapper = mount(CharacterForm, { props: { existingIds: [], ...props } })
  return { wrapper, fake }
}

type W = Awaited<ReturnType<typeof setup>>['wrapper']
const selectByLabel = (wrapper: W, label: string) =>
  wrapper.findAll('label.field').find((l) => l.text().startsWith(label))!.find('select')

// Open one material picker and choose a family from its (lazily loaded) list
async function pick(wrapper: W, label: string, familyName: string) {
  const picker = wrapper.findAllComponents({ name: 'FamilyPicker' }).find((c) => c.props('label') === label)!
  await picker.find('[role="combobox"]').trigger('click')
  await flushPromises()
  await picker.findAll('[role="option"]').find((o) => o.text().includes(familyName))!.trigger('click')
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:preview')
})

describe('CharacterForm', () => {
  it('needs a name and an element before it can save', async () => {
    const { wrapper } = await setup()
    const save = wrapper.find('button[type="submit"]')
    expect(save.attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('Enter a name.')
    expect(wrapper.text()).toContain('Choose an element.')
    await wrapper.find('input[type="text"]').setValue('Mock Character')
    await selectByLabel(wrapper, 'Element').setValue('cryo')
    expect(save.attributes('disabled')).toBeUndefined()
  })

  it('loads nothing about materials until a picker is opened, and then only that slot\'s category', async () => {
    const { wrapper, fake } = await setup()
    expect(fake.queries).toHaveLength(0)
    const gemPicker = wrapper.findAllComponents({ name: 'FamilyPicker' }).find((c) => c.props('label') === 'Ascension gem')!
    await gemPicker.find('[role="combobox"]').trigger('click')
    await flushPromises()
    expect(fake.queries).toHaveLength(1)
    expect(fake.queries[0]?.eq).toEqual({ category: 'gem' })
    expect(gemPicker.findAll('[role="option"] .name').map((o) => o.text())).toEqual(['Not set', 'Mock Gem'])
  })

  it('creates a character with its materials and portrait', async () => {
    const { wrapper, fake } = await setup()
    await wrapper.find('input[type="text"]').setValue('Mock Character')
    await selectByLabel(wrapper, 'Element').setValue('cryo')
    await selectByLabel(wrapper, 'Rarity').setValue('4')
    await pick(wrapper, 'Ascension gem', 'Mock Gem')
    await pick(wrapper, 'Boss drop', 'Mock Boss')

    const file = wrapper.find('input[type="file"]')
    Object.defineProperty(file.element, 'files', { value: [new File(['raw'], 'raw.png', { type: 'image/png' })] })
    await file.trigger('change')
    await flushPromises()
    expect(optimize).toHaveBeenCalledWith(expect.any(File), 512)

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const row = fake.tables.characters?.[0]
    expect(row).toMatchObject({
      id: 'mock-character',
      element: 'cryo',
      rarity: 4,
      gem_family_id: 'mock-gem',
      boss_family_id: 'mock-boss',
      specialty_family_id: null,
    })
    expect(row?.image_path).toMatch(/^characters\/mock-character-/)
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })

  it('blocks a duplicate id', async () => {
    const { wrapper } = await setup({ existingIds: ['mock-character'] })
    await wrapper.find('input[type="text"]').setValue('Mock Character')
    await selectByLabel(wrapper, 'Element').setValue('cryo')
    expect(wrapper.text()).toContain('already exists')
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined()
  })

  it('asks the parent for a new family for the right slot', async () => {
    const { wrapper } = await setup()
    const slot = wrapper.findAllComponents({ name: 'FamilyPicker' }).find((c) => c.props('label') === 'Talent book')!
    await slot.findAll('button').find((b) => b.text() === '+ New family')!.trigger('click')
    expect(wrapper.emitted('new-family')![0]).toEqual(['book'])
  })

  it('lets the parent select a family programmatically (setFamily)', async () => {
    const { wrapper } = await setup()
      ; (wrapper.vm as unknown as { setFamily: (slot: string, id: string) => void }).setFamily('gem', 'mock-gem')
    await flushPromises()
    const gemPicker = wrapper.findAllComponents({ name: 'FamilyPicker' }).find((c) => c.props('label') === 'Ascension gem')!
    expect(gemPicker.props('modelValue')).toBe('mock-gem')
    expect(gemPicker.text()).toContain('Mock Gem')
  })

  it('edit mode is prefilled and keeps the id', async () => {
    const character = {
      id: 'mock-character',
      name: 'Mock Character',
      element: 'cryo' as const,
      rarity: 4 as const,
      imagePath: 'characters/a.webp',
      releaseVersion: '5.4',
      families: { gem: 'mock-gem' },
    }
    const { wrapper, fake } = await setup({ character }, { characters: [{ id: 'mock-character', image_path: 'characters/a.webp' }] })
    expect((wrapper.find('input[type="text"]').element as HTMLInputElement).value).toBe('Mock Character')
    await flushPromises()
    expect(wrapper.text()).toContain('Mock Gem') // the saved gem family's name is shown (looked up by id)
    expect(wrapper.text()).not.toContain('Id:')
    await wrapper.find('input[type="text"]').setValue('Renamed')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(fake.tables.characters?.[0]).toMatchObject({ id: 'mock-character', name: 'Renamed', image_path: 'characters/a.webp', gem_family_id: 'mock-gem' })
  })
})