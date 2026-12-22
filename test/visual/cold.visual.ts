import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, Button, Dialog, Menu, Tooltip } from '../../src/index.ts'

const requested = () => performance.getEntriesByType('resource').map(({ name }) => name).filter(name => /gsap|lenis/.test(name))

document.querySelectorAll('style').forEach((style) => {
  if (style.textContent?.includes('animation: none !important')) {
    style.remove()
  }
})

describe('the first overlay of a page', () => {
  it('plays at once, once, leaves no hidden node and asks for no GSAP', async () => {
    applyPreset(createTheme(presets.material))
    const open = ref(false)
    const wrapper = mount(defineComponent({
      components: { MButton: Button, MDialog: Dialog, MMenu: Menu, MTooltip: Tooltip },
      setup: () => ({ open }),
      template: '<MTooltip text="Saves"><MButton id="save">Save</MButton></MTooltip><MDialog v-model:open="open" title="Visit">Text</MDialog>',
    }), { attachTo: document.body, global: { stubs: { 'transition': false, 'transition-group': false } } })
    const panel = () => document.querySelector('.m-dialog [data-part="panel"]')
    const played = vi.spyOn(Element.prototype, 'animate')
    open.value = true
    await nextTick()
    expect(panel()!.getAnimations()).toHaveLength(1)
    expect(Number(getComputedStyle(panel()!).opacity)).toBeLessThan(0.5)
    expect(played).toHaveBeenCalledTimes(2)
    await vi.waitFor(() => expect(panel()!.getAnimations()).toHaveLength(0))
    expect(getComputedStyle(panel()!).opacity).toBe('1')

    open.value = false
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 40))
    open.value = true
    await nextTick()
    await vi.waitFor(() => expect(document.querySelector('.m-dialog')!.getAnimations({ subtree: true })).toHaveLength(0))
    expect(document.querySelectorAll('.m-dialog')).toHaveLength(1)
    open.value = false
    await nextTick()
    expect(panel()).not.toBeNull()
    await vi.waitFor(() => expect(panel()).toBeNull())

    document.getElementById('save')!.focus()
    const tip = () => document.querySelector('.m-tooltip-content')!
    await vi.waitFor(() => expect(getComputedStyle(tip()).opacity).toBe('1'))
    document.getElementById('save')!.blur()
    await vi.waitFor(() => expect(getComputedStyle(tip()).display).toBe('none'))
    expect(requested()).toEqual([])
    wrapper.unmount()
  })
})
