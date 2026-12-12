// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ImageOptionList from './ImageOptionList.vue'
import type { ImageOption } from './ImageOptionList.vue'

const items: ImageOption[] = [
  { id: 'a', label: 'Alpha', sublabel: '5★', images: [{ src: 'https://x/a.webp', alt: 'Alpha' }] },
  { id: 'b', label: 'Bravo', images: [{ src: 'https://x/b0.webp', alt: 'T1' }, { src: 'https://x/b1.webp', alt: 'T2' }] },
  { id: 'c', label: 'Charlie', images: [{ src: '', alt: 'Charlie' }] },
  { id: 'd', label: 'Delta', images: [] },
]

describe('ImageOptionList', () => {
  it('shows a picture next to every name, and one per tier for multi-image items', () => {
    const w = mount(ImageOptionList, { props: { items } })
    const options = w.findAll('[role="option"]')
    expect(options).toHaveLength(4)
    expect(options[0]?.findAll('img')).toHaveLength(1)
    expect(options[1]?.findAll('img')).toHaveLength(2)
    expect(options[0]?.text()).toContain('Alpha')
    expect(options[0]?.text()).toContain('5★')
  })

  it('marks items without a picture so they cannot be mistaken for a loaded one', () => {
    const w = mount(ImageOptionList, { props: { items } })
    const options = w.findAll('[role="option"]')
    expect(options[2]?.find('img').exists()).toBe(false)
    expect(options[2]?.find('.noimg').exists()).toBe(true) // empty src
    expect(options[3]?.find('.noimg').exists()).toBe(true) // no images at all
  })

  it('loads images lazily with reserved space, and keeps the name as the accessible label', () => {
    const w = mount(ImageOptionList, { props: { items, imageSize: 96 } })
    const img = w.find('img')
    expect(img.attributes('loading')).toBe('lazy')
    expect(img.attributes('decoding')).toBe('async')
    expect(img.attributes('width')).toBe('96')
    expect(img.attributes('height')).toBe('96')
    expect(img.attributes('alt')).toBe('') // decorative: the visible name is the label
    expect(img.attributes('title')).toBe('Alpha')
  })

  it('highlights selected items (one or many)', () => {
    const w = mount(ImageOptionList, { props: { items, selectedIds: ['a', 'c'], multiple: true } })
    const options = w.findAll('[role="option"]')
    expect(options[0]?.classes()).toContain('selected')
    expect(options[0]?.attributes('aria-selected')).toBe('true')
    expect(options[0]?.find('.check').exists()).toBe(true)
    expect(options[1]?.classes()).not.toContain('selected')
    expect(options[2]?.classes()).toContain('selected')
    expect(w.find('[role="listbox"]').attributes('aria-multiselectable')).toBe('true')
  })

  it('emits the id of the clicked item', async () => {
    const w = mount(ImageOptionList, { props: { items } })
    await w.findAll('[role="option"]')[1]?.trigger('click')
    expect(w.emitted('choose')).toEqual([['b']])
  })

  it('switches between list and grid layouts and sizes the pictures', () => {
    const list = mount(ImageOptionList, { props: { items, imageSize: 40 } })
    expect(list.find('ul').classes()).toContain('list')
    expect(list.find('ul').attributes('style')).toContain('--size: 40px')
    const grid = mount(ImageOptionList, { props: { items, layout: 'grid', imageSize: 96 } })
    expect(grid.find('ul').classes()).toContain('grid')
    expect(grid.find('ul').attributes('style')).toContain('--size: 96px')
  })
})