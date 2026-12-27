import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, Dialog } from '../../src/index.ts'

const middle = (box: DOMRect) => box.top + box.height / 2
const box = (part: string) => document.querySelector(`.m-dialog [data-part="${part}"]`)!.getBoundingClientRect()

describe('the header of a dialog', () => {
  it.each(['center', 'end'] as const)('keeps the title and the close button in the middle at %s', async (position) => {
    applyPreset(createTheme(presets.soft))
    const wrapper = mount(Dialog, { attachTo: document.body, props: { open: true, title: 'Edit key', position }, slots: { default: () => h('p', 'Text') } })
    await nextTick()
    const header = middle(box('header'))
    expect(Math.abs(middle(box('title')) - header)).toBeLessThanOrEqual(1)
    expect(Math.abs(middle(box('close')) - header)).toBeLessThanOrEqual(1)
    wrapper.unmount()
  })
})
