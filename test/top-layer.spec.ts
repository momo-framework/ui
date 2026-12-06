import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { useTopLayer } from '../src/composables/top-layer.ts'

const proto = HTMLElement.prototype as unknown as { showPopover?: () => void, hidePopover?: () => void }

afterEach(() => {
  delete proto.showPopover
  delete proto.hidePopover
})

function host(active: () => unknown) {
  const shown = ref(false)
  const el = ref<HTMLElement>()
  const wrapper = mount(defineComponent({
    setup() {
      useTopLayer(() => el.value, active)
      return () => (shown.value ? h('div', { ref: el }) : null)
    },
  }), { attachTo: document.body })
  return { shown, el, wrapper }
}

describe('useTopLayer', () => {
  it('raises a mounted layer into the top layer and again on every change of its state', async () => {
    const order: string[] = []
    proto.showPopover = vi.fn(() => order.push('show'))
    proto.hidePopover = vi.fn(() => order.push('hide'))
    const count = ref(1)
    const { shown, el, wrapper } = host(() => count.value)
    expect(order).toEqual([])
    shown.value = true
    await nextTick()
    await nextTick()
    expect(el.value?.getAttribute('popover')).toBe('manual')
    expect(order).toEqual(['hide', 'show'])
    count.value = 2
    await nextTick()
    expect(order).toEqual(['hide', 'show', 'hide', 'show'])
    count.value = 0
    await nextTick()
    expect(order).toHaveLength(4)
    wrapper.unmount()
  })

  it('leaves the layer alone without popover support', async () => {
    const { shown, el, wrapper } = host(() => true)
    shown.value = true
    await nextTick()
    await nextTick()
    expect(el.value?.hasAttribute('popover')).toBe(false)
    wrapper.unmount()
  })
})
