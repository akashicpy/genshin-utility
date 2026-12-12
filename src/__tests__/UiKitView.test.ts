// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import App from '../App.vue'
import { router } from '../router/index.ts'

describe('/ui route', () => {
  it('is registered in dev (and App links to it)', async () => {
    expect(router.getRoutes().some((r) => r.path === '/ui')).toBe(true)
    await router.push('/')
    await router.isReady()
    const w = mount(App, { global: { plugins: [router] } })
    expect(w.text()).toContain('UI kit')
  })

  it('renders every component in the gallery', async () => {
    await router.push('/ui')
    await router.isReady()
    const w = mount(App, { global: { plugins: [router] } })
    // the view is lazy-loaded, so wait for it
    await new Promise((resolve) => setTimeout(resolve, 50))
    const text = w.text()
    for (const heading of ['Buttons', 'Text input', 'Number input', 'Range input', 'Select and toggle', 'Chips', 'Material rows']) {
      expect(text).toContain(heading)
    }
    expect(w.findAll('input[type="range"]').length).toBeGreaterThanOrEqual(3)
    expect(w.findAll('input[inputmode="numeric"]').length).toBeGreaterThanOrEqual(3)
    expect(w.findAll('button.btn').length).toBeGreaterThanOrEqual(8)
  })
})