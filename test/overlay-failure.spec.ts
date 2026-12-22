import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

vi.mock(import('../src/motion/overlays.ts'), async importOriginal => ({
  ...await importOriginal(),
  overlayEnter: () => Promise.reject(new Error('engine down')),
  overlayLeave: () => {
    throw new Error('no engine')
  },
}))

describe('OverlayTransition when the motion engine fails', () => {
  it('ends the enter and the leave once and names the kind in a warning', async () => {
    const { default: OverlayTransition } = await import('../src/components/OverlayTransition.vue')
    const { MomoUI } = await import('../src/index.ts')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const shown = ref(false)
    const wrapper = mount(defineComponent({
      setup: () => () => h(OverlayTransition, { kind: 'menu' }, () => (shown.value ? h('p', { id: 'popup' }) : null)),
    }), { attachTo: document.body, global: { stubs: { transition: false }, plugins: [[MomoUI, { preset: false, motion: {} }]] as never } })
    shown.value = true
    await nextTick()
    await flushPromises()
    expect(document.getElementById('popup')).not.toBeNull()
    shown.value = false
    await nextTick()
    await flushPromises()
    expect(document.getElementById('popup')).toBeNull()
    const said = warn.mock.calls.flat().join(' ')
    expect(said).toContain('the enter of "menu" failed')
    expect(said).toContain('the leave of "menu" failed')
    warn.mockRestore()
    wrapper.unmount()
  })
})
