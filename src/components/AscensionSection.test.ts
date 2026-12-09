// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// usePlayerData keeps module-level state, so import everything fresh for each test
async function setup() {
  vi.resetModules()
  localStorage.clear()
  const { usePlayerData } = await import('../composables/usePlayerData.ts')
  const { default: AscensionSection } = await import('./AscensionSection.vue')
  const { MOCK_CHARACTER, MOCK_FAMILIES } = await import('../data/mockCatalog.ts')

  const player = usePlayerData()
  player.addCharacter(MOCK_CHARACTER.id)
  const wrapper = mount(AscensionSection, {
    props: { character: MOCK_CHARACTER, families: MOCK_FAMILIES },
  })
  return { wrapper, player, characterId: MOCK_CHARACTER.id }
}

describe('AscensionSection', () => {
  beforeEach(() => localStorage.clear())

  it('starts at level 90 showing the full ascension cost', async () => {
    const { wrapper } = await setup()
    expect(wrapper.text()).toContain('6 of 6 ascensions')
    expect(wrapper.text()).toContain('420,000 Mora')
    expect(wrapper.text()).toContain('Mock Boss Drop')
  })

  it('updates the cost when the slider moves, and saves the choice', async () => {
    const { wrapper, player, characterId } = await setup()
    await wrapper.find('input[type="range"]').setValue(80)
    expect(wrapper.text()).toContain('5 of 6 ascensions')
    expect(wrapper.text()).toContain('300,000 Mora')
    expect(wrapper.text()).not.toContain('Mock Gemstone')
    expect(player.data.value.plans[characterId]?.ascensionTarget).toBe(80)
  })

  it('shows an empty message up to level 20', async () => {
    const { wrapper } = await setup()
    await wrapper.find('input[type="range"]').setValue(20)
    expect(wrapper.text()).toContain('0 of 6 ascensions')
    expect(wrapper.text()).toContain('No ascension materials needed')
  })

  it('preset buttons set the target level', async () => {
    const { wrapper } = await setup()
    const fifty = wrapper.findAll('.presets button').find((b) => b.text() === '50')
    expect(fifty).toBeDefined()
    await fifty!.trigger('click')
    expect(wrapper.text()).toContain('2 of 6 ascensions')
    expect(wrapper.text()).toContain('60,000 Mora')
    expect(fifty!.classes()).toContain('btn-primary') // the chosen preset is highlighted
  })
})