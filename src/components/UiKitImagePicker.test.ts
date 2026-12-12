// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import UiKitImagePickers from './UiKitImagePicker.vue'

describe('UiKitImagePickers (dev gallery section)', () => {
  it('shows three image selects that open into dropdowns with pictures', async () => {
    const w = mount(UiKitImagePickers)
    const triggers = w.findAll('[role="combobox"]')
    expect(triggers).toHaveLength(3)
    expect(w.find('.dropdown').exists()).toBe(false)

    await triggers[0]?.trigger('click')
    const material = w.findAll('[role="option"]')
    expect(material[0]?.text()).toContain('Not set')
    expect(material[1]?.findAll('img')).toHaveLength(4) // all four tier icons
    expect(w.find('.noimg').exists()).toBe(true) // a family without icons yet
  })

  it('the character select keeps its dropdown open while you pick several', async () => {
    const w = mount(UiKitImagePickers)
    await w.findAll('[role="combobox"]')[1]?.trigger('click')
    const options = () => w.findAll('[role="option"]')
    expect(options()[0]?.classes()).not.toContain('selected')
    await options()[0]?.trigger('click')
    expect(options()[0]?.classes()).toContain('selected')
    expect(w.find('.dropdown').exists()).toBe(true)
    expect(w.findAll('[role="combobox"]')[1]?.find('.count').text()).toBe('2')
    await options()[0]?.trigger('click')
    expect(options()[0]?.classes()).not.toContain('selected')
  })

  it('the weapon select picks one and closes', async () => {
    const w = mount(UiKitImagePickers)
    const trigger = w.findAll('[role="combobox"]')[2]
    await trigger?.trigger('click')
    await w.findAll('[role="option"]')[0]?.trigger('click')
    expect(w.find('.dropdown').exists()).toBe(false)
    expect(trigger?.text()).toContain('Mock Character A')
  })
})