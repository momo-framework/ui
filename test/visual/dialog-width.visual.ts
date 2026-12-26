import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { defineComponent, h, nextTick } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, Dialog } from '../../src/index.ts'

afterEach(() => page.viewport(800, 1200))

describe('the width of a dialog', () => {
  it.each(['center', 'end'] as const)('stays inside a phone at %s', async (position) => {
    applyPreset(createTheme(presets.material))
    await page.viewport(390, 800)
    const wide = () => h('div', { style: 'inline-size: 600px' }, 'Wide')
    const wrapper = mount(defineComponent({ render: () => h(Dialog, { open: true, title: 'Club', position }, wide) }), { attachTo: document.body })
    await nextTick()
    const panel = document.querySelector<HTMLElement>('.m-dialog [data-part="panel"]')!
    expect(panel.offsetWidth).toBeLessThanOrEqual(390)
    wrapper.unmount()
  })
})
