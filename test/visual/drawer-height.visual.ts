import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { defineComponent, h, nextTick } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, AppShell } from '../../src/index.ts'

afterEach(() => page.viewport(800, 1200))

describe('the drawer of the shell', () => {
  it('is as tall as a phone and shows its links', async () => {
    applyPreset(createTheme(presets.material))
    await page.viewport(390, 800)
    const items = [{ label: 'Home', to: '/' }, { label: 'Clients', to: '/clients' }]
    const wrapper = mount(defineComponent({ render: () => h(AppShell, { open: true, items }) }), { attachTo: document.body })
    await nextTick()
    await nextTick()
    const sidebar = document.querySelector<HTMLElement>('.m-app-shell > [data-part="sidebar"]')!
    expect(sidebar.hasAttribute('data-floating')).toBe(true)
    expect(sidebar.offsetHeight).toBe(800)
    expect(sidebar.querySelector<HTMLElement>('[data-part="nav"]')!.offsetHeight).toBeGreaterThan(400)
    wrapper.unmount()
  })
})
