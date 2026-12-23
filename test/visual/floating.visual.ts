import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import Select from '../../src/components/Select.vue'
import { anchorPositioning, useFloating } from '../../src/composables/floating.ts'

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

const frame = () => new Promise<number>(resolve => requestAnimationFrame(resolve))

describe('a floating popup in a real browser', () => {
  it('uses CSS anchor positioning in Chromium', () => {
    expect(anchorPositioning()).toBe(true)
  })

  it('stays at its field while it leaves, open after open', async () => {
    const open = ref(false)
    wrapper = mount(defineComponent({
      setup() {
        const anchor = ref<HTMLElement | null>(null)
        const popup = ref<HTMLElement | null>(null)
        const { style } = useFloating(anchor, popup, open, { placement: 'bottom-start', matchWidth: true, topLayer: true })
        return () => h('div', { style: 'padding: 300px 200px' }, [
          h('button', { ref: anchor, id: 'field', style: 'inline-size: 240px; block-size: 36px' }, 'Doctor'),
          h('div', { ref: popup, id: 'popup', style: { ...style.value, blockSize: '120px', background: 'gray' } }),
        ])
      },
    }), { attachTo: document.body })
    await nextTick()
    const field = document.getElementById('field')!.getBoundingClientRect()
    const popup = () => document.getElementById('popup')!.getBoundingClientRect()

    for (const round of [1, 2, 3]) {
      open.value = true
      await nextTick()
      await frame()
      expect(Math.round(popup().left), `round ${round}: open, left`).toBe(Math.round(field.left))
      expect(Math.round(popup().top), `round ${round}: open, top`).toBe(Math.round(field.bottom + 4))

      open.value = false
      await nextTick()
      for (let i = 0; i < 3; i++) {
        await frame()
        expect(Math.round(popup().left), `round ${round}: leaving, left`).toBe(Math.round(field.left))
        expect(Math.round(popup().top), `round ${round}: leaving, top`).toBe(Math.round(field.bottom + 4))
      }
    }
  })

  it('closes a list at its field, not in the corner of the page', async () => {
    wrapper = mount(Select, { props: { options: [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }], modelValue: 1 }, attrs: { style: 'margin: 200px 150px; inline-size: 240px' }, global: { stubs: { transition: false } }, attachTo: document.body })
    const trigger = wrapper.get('[data-part="trigger"]')
    const field = trigger.element.getBoundingClientRect()
    await trigger.trigger('click')
    const popup = document.querySelector<HTMLElement>('.m-select-popup')!
    await new Promise(resolve => setTimeout(resolve, 400))
    popup.querySelectorAll<HTMLElement>('[role="option"]')[1]!.click()
    await nextTick()
    let frames = 0
    while (popup.isConnected && frames < 60) {
      const middle = popup.getBoundingClientRect()
      expect(Math.abs(middle.left + middle.width / 2 - field.left - field.width / 2), `frame ${frames}`).toBeLessThan(12)
      expect(Math.abs(middle.top - field.bottom), `frame ${frames}`).toBeLessThan(20)
      frames++
      await frame()
    }
    expect(frames).toBeGreaterThan(2)
    await nextTick()
    expect((trigger.element as HTMLElement).style.getPropertyValue('anchor-name')).toBe('')
  })
})
