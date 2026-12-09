// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { Component } from 'vue'
import MaterialRow from '../MaterialRow.vue'
import BaseButton from './BaseButton.vue'
import BaseNumberInput from './BaseNumberInput.vue'
import BaseRangeInput from './BaseRangeInput.vue'
import BaseSelect from './BaseSelect.vue'
import BaseTextInput from './BaseTextInput.vue'
import BaseToggle from './BaseToggle.vue'

// Test-utils pattern for v-model: pass modelValue + an update handler that feeds the value back in
function withModel(component: Component, initial: unknown, props: Record<string, unknown> = {}) {
  const wrapper: VueWrapper = mount(component, {
    props: {
      modelValue: initial,
      'onUpdate:modelValue': (value: unknown) => wrapper.setProps({ modelValue: value }),
      ...props,
    },
  })
  return wrapper
}

// current v-model value of a wrapper made by withModel
const modelOf = (w: VueWrapper) => (w.props() as Record<string, unknown>).modelValue

describe('BaseButton', () => {
  it('renders its slot, variant and size classes', () => {
    const w = mount(BaseButton, { props: { variant: 'primary', size: 'sm' }, slots: { default: 'Save' } })
    expect(w.text()).toBe('Save')
    expect(w.classes()).toEqual(expect.arrayContaining(['btn-primary', 'btn-sm']))
  })
  it('passes @click through to the <button> and respects disabled', async () => {
    let clicks = 0
    const w = mount(BaseButton, { attrs: { onClick: () => clicks++ }, slots: { default: 'Go' } })
    await w.trigger('click')
    expect(clicks).toBe(1)
    await w.setProps({ disabled: true })
    expect(w.attributes('disabled')).toBeDefined()
  })
})

describe('BaseTextInput', () => {
  it('updates the model and shows an error instead of the hint', async () => {
    const w = withModel(BaseTextInput, '', { label: 'Name', hint: 'a hint', error: 'Required' })
    await w.find('input').setValue('Ayaka')
    expect(modelOf(w)).toBe('Ayaka')
    expect(w.text()).toContain('Required')
    expect(w.text()).not.toContain('a hint')
  })
})

describe('BaseNumberInput', () => {
  it('steps up and down and disables the buttons at the limits', async () => {
    const w = withModel(BaseNumberInput, 9, { min: 0, max: 10 })
    const [minus, plus] = w.findAll('button')
    await plus?.trigger('click')
    expect(modelOf(w)).toBe(10)
    expect(plus?.attributes('disabled')).toBeDefined()
    await minus?.trigger('click')
    expect(modelOf(w)).toBe(9)
  })
  it('clamps typed values and snaps the box on change', async () => {
    const w = withModel(BaseNumberInput, 5, { min: 0, max: 100 })
    const input = w.find('input')
    await input.setValue('5000')
    expect(modelOf(w)).toBe(100)
    await input.trigger('change')
    expect((input.element as HTMLInputElement).value).toBe('100')
    await input.setValue('-4')
    await input.trigger('change')
    expect(modelOf(w)).toBe(0)
  })
  it('keeps the old value when the box is cleared and committed', async () => {
    const w = withModel(BaseNumberInput, 7)
    const input = w.find('input')
    await input.setValue('')
    expect(modelOf(w)).toBe(7)
    await input.trigger('change')
    expect((input.element as HTMLInputElement).value).toBe('7')
  })
  it('links the label to the input', () => {
    const w = withModel(BaseNumberInput, 1, { label: 'Owned' })
    const id = w.find('input').attributes('id')
    expect(id).toBeTruthy()
    expect(w.find('label').attributes('for')).toBe(id)
  })
})

describe('BaseRangeInput', () => {
  it('updates the model as a number and shows the value', async () => {
    const w = withModel(BaseRangeInput, 1, { min: 1, max: 90, maxLabel: '/ 90', label: 'Level' })
    await w.find('input').setValue(80)
    expect(modelOf(w)).toBe(80)
    expect(typeof modelOf(w)).toBe('number')
    expect(w.text()).toContain('80')
    expect(w.text()).toContain('/ 90')
  })
})

describe('BaseSelect', () => {
  it('shows a disabled placeholder and updates the model', async () => {
    const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]
    const w = withModel(BaseSelect, '', { options, placeholder: 'Choose' })
    expect(w.findAll('option')[0]?.attributes('disabled')).toBeDefined()
    await w.find('select').setValue('b')
    expect(modelOf(w)).toBe('b')
  })
})

describe('BaseToggle', () => {
  it('toggles the model', async () => {
    const w = withModel(BaseToggle, false, { label: 'Hide finished' })
    await w.find('input').setValue(true)
    expect(modelOf(w)).toBe(true)
    expect(w.text()).toContain('Hide finished')
  })
})

describe('MaterialRow', () => {
  it('shows how many more are needed, then Done', async () => {
    const w = withModel(MaterialRow, 0, { name: 'Mock Gemstone', needed: 6 })
    // MaterialRow uses a NAMED model, so the prop is `had`
    const row = mount(MaterialRow, { props: { name: 'Mock Gemstone', needed: 6, had: 2 } })
    expect(row.text()).toContain('4 more')
    expect(row.classes()).not.toContain('done')
    await row.setProps({ had: 10 })
    expect(row.text()).toContain('Done')
    expect(row.classes()).toContain('done')
    w.unmount()
  })
})