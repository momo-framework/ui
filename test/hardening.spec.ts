import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import MomoUI, { CommandPalette, Dialog, FileUpload, NumberInput, Progress, ScrollArea, Slider, Stat, Tooltip, useColorMode, useFloating, useFocusTrap, useFullscreen, useScrollLock, useToast, withViewTransition } from '../src/index.ts'
import { firstDayOf } from '../src/dates.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const host = (setup: () => unknown, render: () => ReturnType<typeof h> = () => h('div')) => mount(defineComponent({ setup, render }), { attachTo: document.body })

const tab = (shiftKey = false) => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('focus trap in layers', () => {
  const layer = (inner: string) => {
    const active = ref(false)
    const box = ref<HTMLElement>()
    const wrapper = host(() => {
      useFocusTrap(box, active)
    }, () => h('div', { ref: box, tabindex: -1, innerHTML: inner }))
    return { wrapper, active }
  }

  it('lets only the top layer move the focus and brings a lost focus back inside', async () => {
    const outer = layer('<button id="o1">O1</button><button id="o2">O2</button>')
    const inner = layer('<button id="i1">I1</button><button id="i2">I2</button>')
    outer.active.value = true
    await tick()
    inner.active.value = true
    await tick()
    expect(document.activeElement?.id).toBe('i1')

    document.getElementById('i2')!.focus()
    tab()
    expect(document.activeElement?.id).toBe('i1')

    const stray = document.createElement('button')
    document.body.append(stray)
    stray.focus()
    tab()
    expect(document.activeElement?.id).toBe('i1')
    stray.focus()
    tab(true)
    expect(document.activeElement?.id).toBe('i2')

    inner.active.value = false
    await tick()
    document.getElementById('o2')!.focus()
    tab()
    expect(document.activeElement?.id).toBe('o1')
    outer.wrapper.unmount()
    inner.wrapper.unmount()
  })

  it('gives the focus back when it unmounts open, unless the old element is gone', async () => {
    const before = document.createElement('button')
    document.body.append(before)
    before.focus()
    const first = layer('<button>A</button>')
    first.active.value = true
    await tick()
    first.wrapper.unmount()
    expect(document.activeElement).toBe(before)

    const second = layer('<button>B</button>')
    second.active.value = true
    await tick()
    before.remove()
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    second.wrapper.unmount()
    expect(focus).not.toHaveBeenCalled()
  })
})

describe('fullscreen refused by the browser', () => {
  it('answers false instead of throwing', async () => {
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true })
    let current: Element | null = null
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => current })
    Element.prototype.requestFullscreen = vi.fn(async () => {
      throw new TypeError('denied')
    })
    document.exitFullscreen = vi.fn(async () => {
      throw new TypeError('denied')
    })
    let api!: ReturnType<typeof useFullscreen>
    const wrapper = host(() => {
      api = useFullscreen()
    })
    await tick()
    expect(await api.enter()).toBe(false)
    current = document.body
    expect(await api.exit()).toBe(false)
    wrapper.unmount()
  })
})

describe('system colour scheme', () => {
  it('follows the system when it changes', async () => {
    let dark = false
    let notify = () => {}
    vi.stubGlobal('matchMedia', () => ({ get matches() {
      return dark
    }, addEventListener: (_: string, listener: () => void) => (notify = listener) }))
    const { resolved } = useColorMode()
    expect(resolved()).toBe('light')
    dark = true
    notify()
    expect(resolved()).toBe('dark')
  })
})

describe('view transitions that are skipped', () => {
  it('swallows the skipped animation, reports a change that failed and cleans the root', async () => {
    const failed = Promise.reject(new Error('skipped'))
    Object.assign(document, { startViewTransition: (update: () => void) => {
      update()
      return { ready: failed, finished: failed }
    } })
    const change = vi.fn()
    await expect(withViewTransition(change)).rejects.toThrow('skipped')
    expect(change).toHaveBeenCalledOnce()
    expect(document.documentElement.dataset.mTransition).toBeUndefined()
    Reflect.deleteProperty(document, 'startViewTransition')
  })
})

describe('scroll lock', () => {
  it('adds the scrollbar to the padding the page already has and restores only what it changed', async () => {
    vi.stubGlobal('innerWidth', document.documentElement.clientWidth + 15)
    document.body.style.paddingRight = '10px'
    document.body.style.color = 'red'
    const active = ref(true)
    const wrapper = host(() => useScrollLock(active))
    expect(document.body.style.paddingRight).toBe('25px')
    expect(document.body.style.overflow).toBe('hidden')
    document.body.style.color = 'blue'
    active.value = false
    await nextTick()
    expect(document.body.style.paddingRight).toBe('10px')
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.color).toBe('blue')
    wrapper.unmount()
  })
})

describe('toasts paused under the pointer', () => {
  it('resume with the time they had left', () => {
    vi.useFakeTimers()
    const toast = useToast()
    const id = toast.add({ title: 'Saved', duration: 1000 })
    vi.advanceTimersByTime(700)
    toast.hold(id)
    toast.hold(id)
    vi.advanceTimersByTime(5000)
    expect(toast.toasts.some(item => item.id === id)).toBe(true)
    toast.release(id)
    toast.release(id)
    vi.advanceTimersByTime(299)
    expect(toast.toasts.some(item => item.id === id)).toBe(true)
    vi.advanceTimersByTime(1)
    expect(toast.toasts.some(item => item.id === id)).toBe(false)
    toast.release(id)
  })
})

describe('floating without an anchor', () => {
  it('watches only the popup', async () => {
    const observed: Element[] = []
    vi.stubGlobal('ResizeObserver', class {
      observe(el: Element) {
        observed.push(el)
      }

      disconnect() {}
    })
    const popup = document.createElement('div')
    document.body.append(popup)
    const wrapper = host(() => useFloating(ref(null), ref(popup), ref(true)))
    await tick()
    expect(observed).toEqual([popup])
    wrapper.unmount()
  })
})

describe('first day of the week', () => {
  const stubLocale = (shape: object | (() => never)) => {
    const Locale = typeof shape === 'function'
      ? shape
      : function (this: object) {
        Object.assign(this, shape)
      }
    vi.stubGlobal('Intl', { ...Intl, Locale })
  }

  it('reads it from the locale', () => {
    stubLocale({ getWeekInfo: () => ({ firstDay: 7 }) })
    expect(firstDayOf('en-US')).toBe(0)
    stubLocale({ weekInfo: { firstDay: 1 } })
    expect(firstDayOf('ru')).toBe(1)
    stubLocale({})
    expect(firstDayOf('hy')).toBe(1)
    stubLocale(() => {
      throw new RangeError('bad tag')
    })
    expect(firstDayOf('??')).toBe(1)
  })
})

describe('tooltip the pointer can reach', () => {
  it('stays open while the pointer moves onto it and closes after', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Tooltip, { props: { text: 'Save', delay: 0 }, slots: { default: '<button>S</button>' }, attachTo: document.body })
    const anchor = wrapper.find('[data-part="root"]')
    const tip = () => document.querySelector<HTMLElement>('[role="tooltip"]')!
    await anchor.trigger('pointerenter')
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(tip().style.display).toBe('')

    await anchor.trigger('pointerleave')
    tip().dispatchEvent(new Event('pointerenter'))
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(tip().style.display).toBe('')

    tip().dispatchEvent(new Event('pointerleave'))
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(tip().style.display).toBe('none')

    await anchor.trigger('pointerenter')
    vi.advanceTimersByTime(1)
    await nextTick()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(tip().style.display).toBe('none')
    wrapper.unmount()
  })
})

describe('edges of numbers', () => {
  it('keeps progress and slider sane on an empty range', () => {
    const progress = mount(Progress, { props: { value: 5, max: 0 } })
    expect(progress.find('[data-part="bar"]').attributes('style')).toContain('width: 0%')
    const slider = mount(Slider, { props: { modelValue: 3, min: 3, max: 3, marks: [3] } })
    expect(slider.attributes('style')).toContain('--_fill: 0%')
  })

  it('writes the delta of a stat in the format of the locale', () => {
    const up = mount(Stat, { props: { label: 'Visits', value: 10, delta: 12.5 } })
    expect(up.find('[data-part="delta"]').text()).toBe('+12.5%')
    const flat = mount(Stat, { props: { label: 'Visits', value: 10, delta: 0 } })
    expect(flat.find('[data-part="delta"]').text()).toBe('0%')
  })

  it('reads digits and minus signs the way the locale writes them', async () => {
    const wrapper = mount(NumberInput, { props: { 'modelValue': null, 'format': { style: 'currency' as const, currency: 'USD' }, 'onUpdate:modelValue': (value: number | null) => wrapper.setProps({ modelValue: value }) } })
    const input = wrapper.find('input')
    await input.setValue('− 1.5')
    await input.trigger('blur')
    await nextTick()
    expect(wrapper.props('modelValue')).toBe(-1.5)
    expect(input.attributes('aria-valuetext')).toBe(input.element.value)
  })
})

describe('drop zone', () => {
  it('keeps the highlight while the drag moves over its own children', async () => {
    const wrapper = mount(FileUpload, { attachTo: document.body })
    const zone = wrapper.find('[data-part="zone"]')
    await zone.trigger('dragenter')
    expect(zone.attributes('data-over')).toBeDefined()
    const inside = new Event('dragleave', { cancelable: true }) as DragEvent
    Object.defineProperty(inside, 'relatedTarget', { value: zone.element.firstElementChild })
    zone.element.dispatchEvent(inside)
    await nextTick()
    expect(zone.attributes('data-over')).toBeDefined()
    await zone.trigger('dragleave')
    expect(zone.attributes('data-over')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('scroll area', () => {
  it('notices content that grows without resizing the box', async () => {
    const wrapper = mount(ScrollArea, { slots: { default: '<p>short</p>' }, attachTo: document.body })
    const box = wrapper.element as HTMLElement
    Object.defineProperty(box, 'scrollHeight', { configurable: true, get: () => 500 })
    Object.defineProperty(box, 'clientHeight', { configurable: true, get: () => 100 })
    box.append(document.createElement('p'))
    await tick()
    expect(box.getAttribute('tabindex')).toBe('0')
    wrapper.unmount()
  })
})

describe('command palette shortcut', () => {
  it('opens with the physical key on any keyboard layout', async () => {
    const wrapper = mount(CommandPalette, { props: { commands: [{ id: 'a', label: 'A', disabled: true }, { id: 'b', label: 'B' }] }, attachTo: document.body })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'л', code: 'KeyK', ctrlKey: true }))
    await nextTick()
    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])
    await wrapper.setProps({ open: true })
    expect(document.querySelector('[role="combobox"]')!.getAttribute('aria-activedescendant')).toMatch(/option-1$/)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true, altKey: true }))
    expect(wrapper.emitted('update:open')).toHaveLength(1)
    wrapper.unmount()
  })
})

describe('overlay motion that fails', () => {
  it('still lets the overlay open and close', async () => {
    const broken = { from: () => {
      throw new Error('broken preset')
    } }
    const wrapper = mount(Dialog, {
      props: { open: false, title: 'Broken' },
      global: { plugins: [[MomoUI, { motion: { overlays: { dialog: broken } } }]], stubs: { transition: false } },
      attachTo: document.body,
    })
    await wrapper.setProps({ open: true })
    await tick()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    await wrapper.setProps({ open: false })
    await tick()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    wrapper.unmount()
  })
})
