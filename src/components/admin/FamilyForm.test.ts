// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FamilyRow } from '../../data/familiesApi'
import { createFakeSupabase } from '../../__tests__/fakeSupabase'

const optimize = vi.fn(async () => new Blob(['optimized-image'], { type: 'image/webp' }))

async function setup(props: { family?: FamilyRow | null; existingIds?: string[] } = {}, fakeOptions = {}) {
  vi.resetModules()
  optimize.mockClear()
  const fake = createFakeSupabase(fakeOptions)
  vi.doMock('../../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: true }))
  vi.doMock('../../lib/imageOptimizer', () => ({ ICON_SIZE: 128, optimizeImage: optimize }))
  const { default: FamilyForm } = await import('./FamilyForm.vue')
  const wrapper = mount(FamilyForm, { props: { existingIds: [], ...props } })
  return { wrapper, fake }
}

const textInputs = (wrapper: Awaited<ReturnType<typeof setup>>['wrapper']) => wrapper.findAll('input[type="text"]')
const saveButton = (wrapper: Awaited<ReturnType<typeof setup>>['wrapper']) => wrapper.find('button[type="submit"]')

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:preview')
})

describe('FamilyForm (create)', () => {
  it('starts empty with Save disabled and says what is missing', async () => {
    const { wrapper } = await setup()
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('Enter a name.')
    expect(wrapper.text()).toContain('Choose a category.')
    expect(wrapper.findAll('.tier')).toHaveLength(0)
  })

  it('shows the right number of tier rows for the category', async () => {
    const { wrapper } = await setup()
    await wrapper.find('select').setValue('gem')
    expect(wrapper.findAll('.tier')).toHaveLength(4)
    await wrapper.find('select').setValue('talent_book')
    expect(wrapper.findAll('.tier')).toHaveLength(3)
    await wrapper.find('select').setValue('boss')
    expect(wrapper.findAll('.tier')).toHaveLength(1)
  })

  it('creates a family from the form and tells the parent', async () => {
    const { wrapper, fake } = await setup()
    const [name, ...tiers] = textInputs(wrapper)
    await name?.setValue('Mock Gem')
    await wrapper.find('select').setValue('gem')
    const tierInputs = textInputs(wrapper).slice(1)
    for (const [i, label] of ['Sliver', 'Fragment', 'Chunk', 'Gemstone'].entries()) await tierInputs[i]?.setValue(`Mock ${label}`)
    expect(tiers).toHaveLength(0) // tier rows only appeared after choosing the category
    expect(wrapper.text()).toContain('mock-gem')

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(fake.rows).toHaveLength(1)
    expect(fake.rows[0]).toMatchObject({ id: 'mock-gem', name: 'Mock Gem', category: 'gem' })
    expect(fake.rows[0]?.tiers.map((t) => t.name)).toEqual(['Mock Sliver', 'Mock Fragment', 'Mock Chunk', 'Mock Gemstone'])
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })

  it('shrinks a picked icon, shows its size, and uploads it on save', async () => {
    const { wrapper, fake } = await setup()
    await textInputs(wrapper)[0]?.setValue('Mock Boss')
    await wrapper.find('select').setValue('boss')
    await textInputs(wrapper)[1]?.setValue('Mock Boss Drop')

    const fileInput = wrapper.find('input[type="file"]')
    Object.defineProperty(fileInput.element, 'files', { value: [new File(['raw'], 'raw.png', { type: 'image/png' })] })
    await fileInput.trigger('change')
    await flushPromises()
    expect(optimize).toHaveBeenCalledWith(expect.any(File), 128)
    expect(wrapper.text()).toContain('KB WebP')
    expect(wrapper.find('.icon img').attributes('src')).toBe('blob:preview')

    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(fake.files.size).toBe(1)
    expect(fake.rows[0]?.tiers[0]?.icon).toMatch(/^materials\/mock-boss-t0-/)
  })

  it('blocks a duplicate id before touching the database', async () => {
    const { wrapper, fake } = await setup({ existingIds: ['mock-gem'] })
    await textInputs(wrapper)[0]?.setValue('Mock Gem')
    await wrapper.find('select').setValue('boss')
    await textInputs(wrapper)[1]?.setValue('x')
    expect(wrapper.text()).toContain('already exists')
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined()
    await wrapper.find('form').trigger('submit')
    expect(fake.rows).toHaveLength(0)
  })

  it('shows a save error from the server instead of closing', async () => {
    const { wrapper } = await setup({}, { failInsert: { message: 'database is on fire' } })
    await textInputs(wrapper)[0]?.setValue('Mock Boss')
    await wrapper.find('select').setValue('boss')
    await textInputs(wrapper)[1]?.setValue('x')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').text()).toContain('database is on fire')
    expect(wrapper.emitted('saved')).toBeUndefined()
  })

  it('emits cancel', async () => {
    const { wrapper } = await setup()
    await wrapper.findAll('button').find((b) => b.text() === 'Cancel')!.trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })
})

describe('FamilyForm (edit)', () => {
  const family: FamilyRow = {
    id: 'mock-gem',
    name: 'Mock Gem',
    category: 'gem',
    tiers: [
      { name: 'Sliver', icon: 'materials/a.webp' },
      { name: 'Fragment' },
      { name: 'Chunk' },
      { name: 'Gemstone' },
    ],
  }

  it('prefills, locks the category and keeps the id', async () => {
    const { wrapper } = await setup({ family }, { families: [family] })
    expect((textInputs(wrapper)[0]?.element as HTMLInputElement).value).toBe('Mock Gem')
    expect(wrapper.find('select').attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('.tier')).toHaveLength(4)
    expect(wrapper.text()).not.toContain('Id:') // the id is fixed once created
  })

  it('saves a rename while keeping the existing icon', async () => {
    const { wrapper, fake } = await setup({ family }, { families: [family] })
    await textInputs(wrapper)[0]?.setValue('Renamed Gem')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(fake.rows[0]?.name).toBe('Renamed Gem')
    expect(fake.rows[0]?.tiers[0]?.icon).toBe('materials/a.webp')
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })
})