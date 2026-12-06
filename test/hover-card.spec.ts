import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { HoverCard } from '../src/index.ts'

const card = () => document.querySelector<HTMLElement>('[data-scope="hover-card"][data-part="content"]') as HTMLElement
const shown = () => card().style.display !== 'none'

const make = (props: Record<string, unknown> = {}) => mount(HoverCard, {
  attachTo: document.body,
  props: { openDelay: 100, closeDelay: 50, ...props },
  slots: { default: '<a id="who" href="#ani">Ani Petrosyan</a>', content: '<p>Patient since 2019</p><a id="inside" href="#visits">Visits</a>' },
})

afterEach(() => {
  vi.useRealTimers()
})

describe('HoverCard', () => {
  it('opens after the delay on hover, stays while the pointer is on the card and closes after it leaves', async () => {
    vi.useFakeTimers()
    const wrapper = make()
    const root = wrapper.find('[data-scope="hover-card"][data-part="root"]')
    expect(wrapper.find('#who').attributes('aria-describedby')).toBe(card().id)

    await root.trigger('pointerenter', { pointerType: 'mouse' })
    vi.advanceTimersByTime(99)
    await nextTick()
    expect(shown()).toBe(false)
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(shown()).toBe(true)
    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])

    await root.trigger('pointerleave')
    card().dispatchEvent(new PointerEvent('pointerenter'))
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(shown()).toBe(true)
    card().dispatchEvent(new PointerEvent('pointerleave'))
    vi.advanceTimersByTime(50)
    await nextTick()
    expect(shown()).toBe(false)
    wrapper.unmount()
  })

  it('ignores a touch, opens on the focus, keeps open while the focus is in the card and closes on Escape', async () => {
    vi.useFakeTimers()
    const wrapper = make()
    const root = wrapper.find('[data-scope="hover-card"][data-part="root"]')
    await root.trigger('pointerenter', { pointerType: 'touch' })
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(shown()).toBe(false)

    await wrapper.find('#who').trigger('focusin')
    vi.advanceTimersByTime(100)
    await nextTick()
    expect(shown()).toBe(true)
    const inside = card().querySelector('#inside') as HTMLElement
    wrapper.find('#who').element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: inside }))
    card().dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(shown()).toBe(true)
    card().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }))
    vi.advanceTimersByTime(50)
    await nextTick()
    expect(shown()).toBe(false)

    await root.trigger('pointerenter', { pointerType: 'mouse' })
    vi.advanceTimersByTime(100)
    await nextTick()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(shown()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(shown()).toBe(false)
    wrapper.unmount()
  })

  it('stays closed when disabled and closes when it becomes disabled', async () => {
    vi.useFakeTimers()
    const wrapper = make({ disabled: true })
    const root = wrapper.find('[data-scope="hover-card"][data-part="root"]')
    await root.trigger('pointerenter', { pointerType: 'mouse' })
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(shown()).toBe(false)

    await wrapper.setProps({ disabled: false, open: true })
    expect(shown()).toBe(true)
    await wrapper.setProps({ disabled: true })
    await nextTick()
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    await wrapper.setProps({ disabled: false })
    wrapper.unmount()
  })
})
