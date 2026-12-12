// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import ImageSelect from './ImageSelect.vue'
import type { ImageOption } from './ImageSelect.vue'

const options: ImageOption[] = [
  { id: 'a', label: 'Alpha', sublabel: '5★', images: [{ src: 'https://x/a.webp', alt: 'Alpha' }] },
  { id: 'b', label: 'Bravo', images: [{ src: 'https://x/b0.webp', alt: 'T1' }, { src: 'https://x/b1.webp', alt: 'T2' }] },
  { id: 'c', label: 'Charlie', images: [{ src: '', alt: 'Charlie' }] },
]

let mounted: ReturnType<typeof mount>[] = []
afterEach(() => {
  mounted.forEach((w) => w.unmount())
  mounted = []
})

// Parent-controlled open/search, like the real wrappers do with v-model
function mountSelect(props: Record<string, unknown> = {}) {
  const wrapper = mount(ImageSelect, {
    attachTo: document.body,
    props: {
      options,
      open: false,
      'onUpdate:open': (v: boolean) => wrapper.setProps({ open: v }),
      search: '',
      'onUpdate:search': (v: string) => wrapper.setProps({ search: v }),
      ...props,
    },
  })
  mounted.push(wrapper)
  return wrapper
}

type W = ReturnType<typeof mountSelect>
const trigger = (w: W) => w.find('[role="combobox"]')
const open = async (w: W) => {
  await trigger(w).trigger('click')
  return w
}
const rows = (w: W) => w.findAll('[role="option"]')

describe('ImageSelect: opening and closing', () => {
  it('is a closed select showing the placeholder; no options are rendered until opened', () => {
    const w = mountSelect({ placeholder: 'Pick one' })
    expect(trigger(w).text()).toContain('Pick one')
    expect(trigger(w).attributes('aria-expanded')).toBe('false')
    expect(w.find('.dropdown').exists()).toBe(false)
    expect(rows(w)).toHaveLength(0)
  })

  it('opens a dropdown under the field when clicked, and closes when clicked again', async () => {
    const w = await open(mountSelect())
    expect(trigger(w).attributes('aria-expanded')).toBe('true')
    expect(w.find('.dropdown').exists()).toBe(true)
    expect(rows(w)).toHaveLength(3)
    await trigger(w).trigger('click')
    expect(w.find('.dropdown').exists()).toBe(false)
  })

  it('tells the parent when it opens, so options can be loaded lazily', async () => {
    const w = mountSelect({ open: undefined, 'onUpdate:open': undefined })
    await trigger(w).trigger('click')
    expect(w.emitted('update:open')).toEqual([[true]])
  })

  it('closes on Escape and on a click outside', async () => {
    const w = await open(mountSelect())
    await w.find('.search, .options').trigger('keydown', { key: 'Escape' })
    expect(w.find('.dropdown').exists()).toBe(false)

    await open(w)
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await w.vm.$nextTick()
    expect(w.find('.dropdown').exists()).toBe(false)
  })

  it('does not close when the click is inside it', async () => {
    const w = await open(mountSelect())
    w.find('.dropdown').element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await w.vm.$nextTick()
    expect(w.find('.dropdown').exists()).toBe(true)
  })

  it('does nothing when disabled', async () => {
    const w = mountSelect({ disabled: true })
    await trigger(w).trigger('click')
    expect(w.find('.dropdown').exists()).toBe(false)
    expect(trigger(w).attributes('disabled')).toBeDefined()
  })
})

describe('ImageSelect: rows with pictures', () => {
  it('shows a picture next to every name, one per tier for multi-picture items', async () => {
    const w = await open(mountSelect())
    expect(rows(w)[0]?.findAll('img')).toHaveLength(1)
    expect(rows(w)[1]?.findAll('img')).toHaveLength(2)
    expect(rows(w)[0]?.text()).toContain('Alpha')
    expect(rows(w)[0]?.text()).toContain('5★')
  })

  it('marks items without a picture so they cannot be mistaken for a loaded one', async () => {
    const w = await open(mountSelect())
    expect(rows(w)[2]?.find('img').exists()).toBe(false)
    expect(rows(w)[2]?.find('.noimg').exists()).toBe(true)
  })

  it('loads pictures lazily with reserved space and treats them as decorative', async () => {
    const w = await open(mountSelect({ imageSize: 40 }))
    const img = rows(w)[0]?.find('img')
    expect(img?.attributes('loading')).toBe('lazy')
    expect(img?.attributes('width')).toBe('40')
    expect(img?.attributes('height')).toBe('40')
    expect(img?.attributes('alt')).toBe('')
    expect(img?.attributes('title')).toBe('Alpha')
  })

  it('shows the chosen option, with its pictures, in the closed field', () => {
    const w = mountSelect({ current: options[1], selectedIds: ['b'] })
    expect(trigger(w).text()).toContain('Bravo')
    expect(trigger(w).findAll('img')).toHaveLength(2)
  })
})

describe('ImageSelect: choosing', () => {
  it('single mode: clicking a row emits choose and closes the dropdown', async () => {
    const w = await open(mountSelect())
    await rows(w)[1]?.trigger('click')
    expect(w.emitted('choose')).toEqual([['b']])
    expect(w.find('.dropdown').exists()).toBe(false)
  })

  it('highlights the chosen row and starts there when opened', async () => {
    const w = await open(mountSelect({ selectedIds: ['b'], current: options[1] }))
    expect(rows(w)[1]?.classes()).toContain('selected')
    expect(rows(w)[1]?.classes()).toContain('active')
    expect(rows(w)[1]?.find('.check').exists()).toBe(true)
  })

  it('multiple mode: stays open, shows checks and a count on the closed field', async () => {
    const w = await open(mountSelect({ multiple: true, selectedIds: ['a', 'c'] }))
    await rows(w)[1]?.trigger('click')
    expect(w.emitted('choose')).toEqual([['b']])
    expect(w.find('.dropdown').exists()).toBe(true)
    expect(rows(w)[0]?.classes()).toContain('selected')
    expect(rows(w)[2]?.classes()).toContain('selected')
    expect(trigger(w)?.find('.count').text()).toBe('2')
    expect(w.find('[role="listbox"]').attributes('aria-multiselectable')).toBe('true')
  })

  it('clearable: a "Not set" row emits clear', async () => {
    const w = await open(mountSelect({ clearable: true, selectedIds: ['a'], current: options[0] }))
    expect(rows(w)).toHaveLength(4)
    expect(rows(w)[0]?.text()).toContain('Not set')
    await rows(w)[0]?.trigger('click')
    expect(w.emitted('clear')).toHaveLength(1)
    expect(w.emitted('choose')).toBeUndefined()
  })
})

describe('ImageSelect: keyboard', () => {
  it('arrow keys move the highlight and Enter chooses it', async () => {
    const w = await open(mountSelect())
    const list = w.find('.options')
    expect(list.attributes('aria-activedescendant')).toBe(rows(w)[0]?.attributes('id'))
    await list.trigger('keydown', { key: 'ArrowDown' })
    await list.trigger('keydown', { key: 'ArrowDown' })
    expect(rows(w)[2]?.classes()).toContain('active')
    await list.trigger('keydown', { key: 'ArrowDown' }) // stops at the end
    expect(rows(w)[2]?.classes()).toContain('active')
    await list.trigger('keydown', { key: 'ArrowUp' })
    await list.trigger('keydown', { key: 'Enter' })
    expect(w.emitted('choose')).toEqual([['b']])
  })

  it('Home and End jump to the first and last row', async () => {
    const w = await open(mountSelect())
    const list = w.find('.options')
    await list.trigger('keydown', { key: 'End' })
    expect(rows(w)[2]?.classes()).toContain('active')
    await list.trigger('keydown', { key: 'Home' })
    expect(rows(w)[0]?.classes()).toContain('active')
  })

  it('ArrowDown on the closed field opens it', async () => {
    const w = mountSelect()
    await trigger(w).trigger('keydown', { key: 'ArrowDown' })
    expect(w.find('.dropdown').exists()).toBe(true)
  })

  it('Enter in the search box is swallowed so it cannot submit a surrounding form', async () => {
    const w = await open(mountSelect({ searchable: true }))
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    w.find('.search').element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('hovering a row moves the highlight to it', async () => {
    const w = await open(mountSelect())
    await rows(w)[2]?.trigger('mousemove')
    expect(rows(w)[2]?.classes()).toContain('active')
  })
})

describe('ImageSelect: search, paging and states', () => {
  it('shows a search box only when searchable, and reports typing through v-model:search', async () => {
    expect((await open(mountSelect())).find('.search').exists()).toBe(false)
    const w = await open(mountSelect({ searchable: true }))
    expect(w.find('.search').exists()).toBe(true)
    await w.find('.search').setValue('bra')
    expect(w.emitted('update:search')).toEqual([['bra']])
  })

  it('clears the search when it closes', async () => {
    const w = await open(mountSelect({ searchable: true }))
    await w.find('.search').setValue('bra')
    await trigger(w).trigger('click')
    expect(w.props('search')).toBe('')
  })

  it('shows Load more only when there is more, and emits load-more', async () => {
    const w = await open(mountSelect({ hasMore: true }))
    const more = w.findAll('button').find((b) => b.text() === 'Load more')!
    await more.trigger('click')
    expect(w.emitted('load-more')).toHaveLength(1)
    await w.setProps({ loadingMore: true })
    expect(w.findAll('button').find((b) => b.text() === 'Loading…')!.attributes('disabled')).toBeDefined()
    await w.setProps({ hasMore: false })
    expect(w.findAll('button').some((b) => b.text() === 'Load more')).toBe(false)
  })

  it('shows Loading…, an empty message, or an error instead of rows', async () => {
    const w = await open(mountSelect({ options: [], loading: true }))
    expect(w.text()).toContain('Loading…')
    expect(w.find('[role="listbox"]').exists()).toBe(false)
    await w.setProps({ loading: false, emptyText: 'No families yet.' })
    expect(w.text()).toContain('No families yet.')
    await w.setProps({ error: 'network down' })
    expect(w.find('[role="alert"]').text()).toBe('network down')
    expect(w.text()).not.toContain('No families yet.')
  })

  it('still shows the empty message when the only row is the "Not set" row', async () => {
    const w = await open(mountSelect({ options: [], clearable: true, emptyText: 'No gem families yet.' }))
    expect(w.text()).toContain('No gem families yet.')
    expect(rows(w)).toHaveLength(1)
    expect(rows(w)[0]?.text()).toContain('Not set')
  })

  it('keeps the highlight on a real row when the results shrink', async () => {
    const w = await open(mountSelect())
    await w.find('.options').trigger('keydown', { key: 'End' })
    await w.setProps({ options: options.slice(0, 1) })
    expect(rows(w)).toHaveLength(1)
    expect(rows(w)[0]?.classes()).toContain('active')
  })
})

describe('ImageSelect: accessibility', () => {
  it('is a labelled combobox that controls a listbox of options', async () => {
    const w = mountSelect({ label: 'Ascension gem' })
    expect(w.find('.label').text()).toBe('Ascension gem')
    expect(trigger(w).attributes('aria-haspopup')).toBe('listbox')
    expect(trigger(w).attributes('aria-labelledby')).toBe(w.find('.label').attributes('id'))
    await open(w)
    expect(trigger(w).attributes('aria-controls')).toBe(w.find('[role="listbox"]').attributes('id'))
    expect(rows(w)[0]?.attributes('aria-selected')).toBe('false')
  })
})