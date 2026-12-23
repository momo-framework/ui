import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import type { Ref } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, focusable, useColorMode, useDismiss, useFloating, useFocusTrap, useFullscreen, useScrollLock, useTheme, useToast, vRipple, withViewTransition } from '../src/index.ts'
import { useConfig } from '../src/index.ts'
import { bindColorMode } from '../src/state/theme.ts'
import type { ColorMode } from '../src/state/theme.ts'
import type { FloatingOptions } from '../src/composables/floating.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const host = (setup: () => unknown, render: () => ReturnType<typeof h> = () => h('div')) => mount(defineComponent({ setup, render }), { attachTo: document.body })

const press = (key: string, shiftKey = false) => document.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('useFocusTrap', () => {
  const trap = (inner: string, initial?: () => HTMLElement | null) => {
    const active = ref(false)
    const box = ref<HTMLElement>()
    const wrapper = host(() => {
      useFocusTrap(box, active, initial)
    }, () => h('div', { ref: box, tabindex: -1, innerHTML: inner }))
    return { wrapper, active, box }
  }

  it('loops Tab and Shift+Tab inside and gives the focus back', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    const { active, wrapper } = trap('<button id="a">A</button><button id="b">B</button>')
    active.value = true
    await tick()
    const a = document.getElementById('a')!
    const b = document.getElementById('b')!
    expect(document.activeElement).toBe(a)

    press('Tab', true)
    expect(document.activeElement).toBe(b)
    press('Tab')
    expect(document.activeElement).toBe(a)
    press('Tab', true)
    expect(document.activeElement).toBe(b)
    a.focus()
    press('Tab')
    expect(document.activeElement).toBe(a)
    press('Enter')

    active.value = false
    await tick()
    expect(document.activeElement).toBe(outside)
    wrapper.unmount()
  })

  it('holds the focus on the box when nothing inside takes it', async () => {
    const { active, box, wrapper } = trap('<p>Nothing to focus</p>')
    active.value = true
    await tick()
    expect(document.activeElement).toBe(box.value)
    press('Tab')
    expect(document.activeElement).toBe(box.value)
    wrapper.unmount()
  })

  it('starts on autofocus or on the element it is given', async () => {
    const first = trap('<button>A</button><input id="auto" autofocus>')
    first.active.value = true
    await tick()
    expect(document.activeElement?.id).toBe('auto')
    first.wrapper.unmount()

    const second = trap('<button>A</button><button id="given">B</button>', () => document.getElementById('given'))
    second.active.value = true
    await tick()
    expect(document.activeElement?.id).toBe('given')
    second.wrapper.unmount()
  })

  it('ignores keys while the box is gone', async () => {
    const active = ref(true)
    const wrapper = host(() => {
      useFocusTrap(ref(null), active)
    })
    await tick()
    press('Tab')
    document.dispatchEvent(new FocusEvent('focusin'))
    wrapper.unmount()
  })

  it('brings a focus moved outside by code or pointer back to where it was', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    const { active, wrapper } = trap('<button id="a">A</button><button id="b">B</button>')
    active.value = true
    await tick()
    document.getElementById('b')!.focus()

    outside.focus()
    expect(document.activeElement?.id).toBe('b')

    document.getElementById('b')!.remove()
    outside.focus()
    expect(document.activeElement?.id).toBe('a')
    wrapper.unmount()
    outside.remove()
  })

  it('takes the focus back on Tab after it fell to the page', async () => {
    const { active, wrapper } = trap('<button id="a">A</button><button id="b">B</button>')
    active.value = true
    await tick()
    ;(document.activeElement as HTMLElement).blur()
    press('Tab')
    expect(document.activeElement?.id).toBe('a')
    ;(document.activeElement as HTMLElement).blur()
    press('Tab', true)
    expect(document.activeElement?.id).toBe('b')
    wrapper.unmount()
  })

  it('pulls an early escape to the first element before the start focus lands', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    const { active, wrapper } = trap('<button id="a">A</button>')
    await tick()
    active.value = true
    await nextTick()
    outside.focus()
    expect(document.activeElement?.id).toBe('a')
    wrapper.unmount()
    outside.remove()
  })

  it('falls back to the box when the focus leaves and nothing inside takes it', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    const { active, box, wrapper } = trap('<button id="only">Only</button>')
    active.value = true
    await tick()
    document.getElementById('only')!.remove()
    outside.focus()
    expect(document.activeElement).toBe(box.value)
    wrapper.unmount()
    outside.remove()
  })

  it('lets the focus into layers opened above the trap', async () => {
    const { active, wrapper } = trap('<button id="a">A</button>')
    active.value = true
    await tick()
    const popup = document.createElement('div')
    popup.innerHTML = '<button id="in-popup">P</button>'
    document.body.append(popup)
    const open = ref(true)
    const layer = host(() => {
      useDismiss(open, () => [null, popup], () => (open.value = false))
    })
    await tick()

    document.getElementById('in-popup')!.focus()
    expect(document.activeElement?.id).toBe('in-popup')

    open.value = false
    await tick()
    document.getElementById('a')!.focus()
    document.getElementById('in-popup')!.focus()
    expect(document.activeElement?.id).toBe('a')
    layer.unmount()
    wrapper.unmount()
    popup.remove()
  })

  it('leaves the focus alone once released and for focus on non-elements', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    const { active, wrapper } = trap('<button id="a">A</button>')
    active.value = true
    await tick()
    document.dispatchEvent(new FocusEvent('focusin'))
    expect(document.activeElement?.id).toBe('a')
    active.value = false
    await tick()
    outside.focus()
    expect(document.activeElement).toBe(outside)
    wrapper.unmount()
    outside.remove()
  })

  it('skips hidden and inert elements', () => {
    const root = document.createElement('div')
    root.innerHTML = '<button id="ok">A</button><div inert><button>B</button></div><button aria-hidden="true">C</button><button disabled>D</button><button style="display: none">E</button><div hidden><button>F</button></div>'
    document.body.append(root)
    expect(focusable(root).map(el => el.id)).toEqual(['ok'])
  })
})

describe('useFullscreen', () => {
  const stubFullscreen = (enabled: boolean) => {
    let current: Element | null = null
    const enter = (element: Element) => {
      current = element
      document.dispatchEvent(new Event('fullscreenchange'))
    }
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => enabled })
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => current })
    const request = vi.fn(async function (this: Element) {
      enter(this)
    })
    Element.prototype.requestFullscreen = request
    const exit = vi.fn(async () => {
      current = null
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    document.exitFullscreen = exit
    return { request, exit }
  }

  it('enters, leaves and toggles the page', async () => {
    const { request, exit } = stubFullscreen(true)
    let api!: ReturnType<typeof useFullscreen>
    const wrapper = host(() => {
      api = useFullscreen()
    })
    await tick()
    expect(api.supported.value).toBe(true)
    await api.toggle()
    expect(request).toHaveBeenCalledOnce()
    expect(api.active.value).toBe(true)
    await api.enter()
    expect(request).toHaveBeenCalledOnce()
    await api.toggle()
    expect(exit).toHaveBeenCalledOnce()
    await api.exit()
    expect(exit).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('follows its own element and does nothing where fullscreen is off', async () => {
    const { request } = stubFullscreen(false)
    const target = document.createElement('section')
    let api!: ReturnType<typeof useFullscreen>
    const wrapper = host(() => {
      api = useFullscreen(target)
    })
    await tick()
    await api.enter()
    expect(request).not.toHaveBeenCalled()
    expect(api.active.value).toBe(false)
    wrapper.unmount()
  })
})

describe('withViewTransition', () => {
  const stubTransition = () => {
    const start = vi.fn((update: () => void) => {
      update()
      return { finished: Promise.resolve() }
    })
    Object.assign(document, { startViewTransition: start })
    return { start }
  }

  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition')
  })

  it('fades a change in and marks the page while it runs', async () => {
    const { start } = stubTransition()
    const change = vi.fn()
    withViewTransition(change)
    expect(document.documentElement.dataset.mTransition).toBe('fade')
    await tick()
    expect(start).toHaveBeenCalledOnce()
    expect(change).toHaveBeenCalledOnce()
    expect(document.documentElement.dataset.mTransition).toBeUndefined()
    withViewTransition(() => undefined, 'morph')
    expect(document.documentElement.dataset.mTransition).toBe('morph')
    await tick()
  })

  it('changes at once with reduced motion, in a hidden tab or without the API', () => {
    const change = vi.fn()
    withViewTransition(change)
    const { start } = stubTransition()
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    withViewTransition(change)
    visibility.mockRestore()
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }))
    withViewTransition(change)
    expect(change).toHaveBeenCalledTimes(3)
    expect(start).not.toHaveBeenCalled()
  })
})

describe('useToast', () => {
  it('pauses on hold and runs again on release', () => {
    vi.useFakeTimers()
    const toast = useToast()
    toast.clear()
    const id = toast.info('Saved', { duration: 1000 })
    toast.warning('Line busy')
    expect(toast.toasts.map(t => t.tone)).toEqual(['info', 'warning'])
    toast.hold(id)
    vi.advanceTimersByTime(2000)
    expect(toast.toasts.some(t => t.id === id)).toBe(true)
    toast.release(id)
    toast.release(id)
    vi.advanceTimersByTime(1000)
    expect(toast.toasts.some(t => t.id === id)).toBe(false)
    toast.release(id)
    const sticky = toast.add({ title: 'Stay', duration: 0 })
    toast.release(sticky)
    vi.advanceTimersByTime(10000)
    expect(toast.toasts.some(t => t.id === sticky)).toBe(true)
    toast.dismiss(999)
    toast.clear()
    vi.useRealTimers()
  })

  it('keeps an error until it is closed and gives it a timer only when asked', () => {
    vi.useFakeTimers()
    const toast = useToast()
    toast.clear()
    const failed = toast.error('Not saved')
    const timed = toast.error('Retrying', { duration: 1000 })
    const saved = toast.success('Saved')
    vi.advanceTimersByTime(60_000)
    expect(toast.toasts.map(t => t.id)).toEqual([failed])
    expect(toast.toasts.some(t => t.id === timed || t.id === saved)).toBe(false)
    toast.clear()
    vi.useRealTimers()
  })
})

describe('useToast told twice', () => {
  it('stays held by the person through a repeat and closes only after the last hold is let go', () => {
    vi.useFakeTimers()
    const toast = useToast()
    toast.clear()
    const id = toast.info('Saved', { duration: 1000 })
    toast.hold(id)
    expect(toast.info('Saved', { duration: 1000 })).toBe(id)
    vi.advanceTimersByTime(5000)
    expect(toast.toasts.find(t => t.id === id)?.count).toBe(2)
    toast.release(id)
    vi.advanceTimersByTime(1000)
    expect(toast.toasts.some(t => t.id === id)).toBe(false)

    const queued = toast.info('Copied', { duration: 1000 })
    toast.hold(queued)
    toast.info('Copied', { duration: 3000 })
    toast.release(queued)
    vi.advanceTimersByTime(2999)
    expect(toast.toasts.some(t => t.id === queued)).toBe(true)
    vi.advanceTimersByTime(1)
    expect(toast.toasts.some(t => t.id === queued)).toBe(false)
    vi.useRealTimers()
  })

  it('keeps a waiting toast in the queue through a repeat until it has room and the person lets go', () => {
    vi.useFakeTimers()
    const toast = useToast()
    toast.clear()
    toast.showAtMost(1)
    const id = toast.add({ title: 'Line busy', duration: 0 })
    toast.hold(id)
    toast.add({ title: 'Undo?', action: { label: 'Undo', onClick: () => {} } })
    toast.add({ title: 'Line busy', duration: 0 })
    vi.advanceTimersByTime(60_000)
    expect(toast.toasts.find(t => t.id === id)?.count).toBe(2)
    toast.clear()
    toast.showAtMost(3)
    vi.useRealTimers()
  })

  it('keeps the hold of a toast that waits forever and then gets a time', () => {
    vi.useFakeTimers()
    const toast = useToast()
    toast.clear()
    const id = toast.add({ title: 'Line busy', duration: 0 })
    toast.hold(id)
    toast.add({ title: 'Line busy', duration: 1000 })
    vi.advanceTimersByTime(5000)
    expect(toast.toasts.some(t => t.id === id)).toBe(true)
    toast.release(id)
    vi.advanceTimersByTime(1000)
    expect(toast.toasts.some(t => t.id === id)).toBe(false)
    vi.useRealTimers()
  })
})

describe('useToast on a crowded screen', () => {
  it('shows at most three, drops the stale ones and lets the waiting ones in as others close', () => {
    vi.useFakeTimers()
    const toast = useToast()
    toast.clear()
    toast.showAtMost(3)
    const failed = toast.error('Not saved')
    const undo = toast.info('Removed', { duration: 1000, action: { label: 'Undo', onClick: () => {} } })
    toast.success('One')
    toast.success('Two')
    const three = toast.success('Three')
    expect(toast.shown.value.map(t => t.title)).toEqual(['One', 'Two', 'Three'])
    expect(toast.toasts.map(t => t.title)).toEqual(['Not saved', 'Removed', 'One', 'Two', 'Three'])

    vi.advanceTimersByTime(1999)
    toast.dismiss(three)
    expect(toast.shown.value.map(t => t.title)).toEqual(['Removed', 'One', 'Two'])
    vi.advanceTimersByTime(1)
    expect(toast.shown.value.map(t => t.id)).toEqual([failed, undo])
    vi.advanceTimersByTime(998)
    expect(toast.toasts.some(t => t.id === undo)).toBe(true)
    vi.advanceTimersByTime(1)
    expect(toast.toasts.map(t => t.id)).toEqual([failed])
    toast.clear()
    vi.useRealTimers()
  })

  it('counts a repeated toast instead of stacking it and restarts its time', () => {
    vi.useFakeTimers()
    const toast = useToast()
    toast.clear()
    toast.showAtMost(2.7)
    const first = toast.success('Saved')
    vi.advanceTimersByTime(1500)
    const again = toast.success('Saved')
    toast.success('Saved', { description: 'Other' })
    expect(again).toBe(first)
    expect(toast.toasts.map(t => t.count)).toEqual([2, 1])
    vi.advanceTimersByTime(1999)
    expect(toast.toasts.some(t => t.id === first)).toBe(true)
    toast.hold(first)
    toast.hold(first)
    vi.advanceTimersByTime(5000)
    expect(toast.toasts.some(t => t.id === first)).toBe(true)
    toast.release(first)
    vi.advanceTimersByTime(1)
    expect(toast.toasts.some(t => t.id === first)).toBe(false)
    const held = toast.info('Held', { duration: 1000, action: { label: 'Undo', onClick: () => {} } })
    toast.hold(held)
    toast.showAtMost(1)
    toast.success('Pushes out')
    toast.success('And again')
    expect(toast.toasts.map(t => t.title)).toEqual(['Held', 'And again'])
    toast.release(held)
    vi.advanceTimersByTime(1500)
    expect(toast.toasts.some(t => t.id === held)).toBe(true)
    vi.advanceTimersByTime(1500)
    expect(toast.toasts.some(t => t.id === held)).toBe(false)
    toast.clear()
    toast.showAtMost(0)
    expect(toast.shown.value).toHaveLength(0)
    toast.error('Down')
    toast.error('Down')
    expect(toast.shown.value.map(t => t.count)).toEqual([2])
    toast.clear()
    toast.showAtMost(3)
    vi.useRealTimers()
  })
})

describe('useColorMode', () => {
  afterEach(() => {
    bindColorMode(useConfig(), null)
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('writes the mode to the page and to storage and reads it back', () => {
    const color = useColorMode()
    color.set('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('momo-theme')).toBe('dark')
    expect(color.resolved()).toBe('dark')
    color.set('system')
    expect(document.documentElement.dataset.theme).toBeUndefined()

    localStorage.setItem('momo-theme', 'light')
    color.restore()
    expect(color.mode.value).toBe('light')
    localStorage.setItem('momo-theme', 'purple')
    color.restore()
    expect(color.mode.value).toBe('light')
    color.set('system')
  })

  it('resolves system by the media query', () => {
    const color = useColorMode()
    color.set('system')
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    expect(color.resolved()).toBe('dark')
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    expect(color.resolved()).toBe('light')
  })

  it('lives without storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const color = useColorMode()
    color.set('dark')
    color.restore()
    expect(color.mode.value).toBe('dark')
    vi.restoreAllMocks()
    color.set('system')
  })

  it('hands the mode to an outer source', () => {
    const mode: Ref<ColorMode> = ref('light')
    const set = vi.fn((value: ColorMode) => {
      mode.value = value
    })
    bindColorMode(useConfig(), { mode, set })
    const color = useColorMode()
    color.set('dark')
    color.restore()
    expect(set).toHaveBeenCalledWith('dark')
    expect(color.mode).toBe(mode)
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })
})

describe('useDismiss', () => {
  const layer = (outside?: boolean) => {
    const open = ref(true)
    const close = vi.fn()
    const box = document.createElement('div')
    document.body.append(box)
    const wrapper = host(() => {
      useDismiss(open, () => [box, null], close, outside === undefined ? undefined : { outside })
    })
    return { open, close, box, wrapper }
  }

  it('closes the top layer only, by Escape and by a click outside', async () => {
    const lower = layer()
    const upper = layer()
    await tick()
    press('Escape')
    expect(upper.close).toHaveBeenCalledWith('escape', expect.any(KeyboardEvent))
    expect(lower.close).not.toHaveBeenCalled()
    upper.box.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(upper.close).toHaveBeenCalledTimes(1)
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(upper.close).toHaveBeenCalledWith('outside', expect.any(PointerEvent))
    expect(lower.close).not.toHaveBeenCalled()
    upper.open.value = false
    await tick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(lower.close).toHaveBeenCalledWith('outside', expect.any(PointerEvent))
    upper.wrapper.unmount()
    lower.wrapper.unmount()
  })

  it('keeps a layer that does not close from outside', async () => {
    const only = layer(false)
    await tick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(only.close).not.toHaveBeenCalled()
    only.wrapper.unmount()
  })
})

describe('useFloating', () => {
  const rect = (left: number, top: number, width = 100, height = 30) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect

  const place = async (placement: Parameters<typeof useFloating>[3], anchorRect: DOMRect, size = { width: 200, height: 150 }, dir = 'ltr') => {
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      fn()
      return 1
    })
    const anchor = document.createElement('button')
    anchor.style.direction = dir
    document.body.append(anchor)
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(anchorRect)
    const floating = document.createElement('div')
    Object.defineProperty(floating, 'offsetWidth', { value: size.width })
    Object.defineProperty(floating, 'offsetHeight', { value: size.height })
    document.body.append(floating)
    let api!: ReturnType<typeof useFloating>
    const open = ref(true)
    const wrapper = host(() => {
      api = useFloating(ref(anchor), ref(floating), open, placement)
    })
    await tick()
    return { api, wrapper, open, anchor }
  }

  it('flips to the side with room', async () => {
    const view = { width: innerWidth, height: innerHeight }
    const below = await place({ placement: 'bottom-start' }, rect(100, view.height - 40))
    expect(below.api.placement.value).toBe('top-start')
    const above = await place({ placement: 'top-end' }, rect(100, 10))
    expect(above.api.placement.value).toBe('bottom-end')
    const right = await place({ placement: 'right-start' }, rect(view.width - 50, 100))
    expect(right.api.placement.value).toBe('left-start')
    const left = await place({ placement: 'left-start' }, rect(10, 100))
    expect(left.api.placement.value).toBe('right-start')
    expect(left.api.style.value.left).toBe(`${10 + 100 + 4}px`)
    const centre = await place({ placement: 'bottom', matchWidth: true, offset: 8 }, rect(300, 100))
    expect(centre.api.placement.value).toBe('bottom')
    expect(centre.api.style.value.width).toBe('100px')
    expect(centre.api.style.value.top).toBe('138px')
    const fixed = await place({ placement: 'bottom-start', matchWidth: true, width: '18rem' }, rect(300, 100))
    expect(fixed.api.style.value.width).toBe('18rem')
    for (const item of [below, above, right, left, centre, fixed]) item.wrapper.unmount()
  })

  it('leaves the place to CSS anchor positioning where the browser has it', async () => {
    vi.stubGlobal('CSS', { supports: () => true })
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      fn()
      return 1
    })
    const listen = vi.spyOn(window, 'addEventListener')
    const anchor = document.createElement('button')
    anchor.style.setProperty('anchor-name', '--own')
    document.body.append(anchor)
    const floating = document.createElement('div')
    document.body.append(floating)
    const anchorAt = vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(100, 300))
    const floatingAt = vi.spyOn(floating, 'getBoundingClientRect').mockReturnValue(rect(100, 334, 200, 150))
    const options = ref<FloatingOptions>({ placement: 'bottom-start', matchWidth: true })
    const open = ref(true)
    let api!: ReturnType<typeof useFloating>
    const wrapper = host(() => {
      api = useFloating(ref(anchor), ref(floating), open, options)
    })
    await tick()
    const name = anchor.style.getPropertyValue('anchor-name')
    expect(name).toMatch(/^--m-anchor-\d+$/)
    expect(api.style.value).toMatchObject({ 'position': 'fixed', 'position-anchor': name, 'position-area': 'block-end span-inline-end', 'position-try-fallbacks': 'flip-block, flip-inline, flip-block flip-inline', 'inset': 'auto', 'margin': '4px 0', 'width': 'anchor-size(width)' })
    expect(api.style.value.top).toBeUndefined()
    expect(api.placement.value).toBe('bottom-start')
    expect(listen.mock.calls.filter(([type]) => type === 'scroll' || type === 'resize')).toHaveLength(2)
    floatingAt.mockReturnValue(rect(100, 140, 200, 150))
    window.dispatchEvent(new Event('scroll'))
    expect(api.placement.value).toBe('top-start')
    floatingAt.mockReturnValue(rect(100, 334, 200, 150))
    window.dispatchEvent(new Event('resize'))
    expect(api.placement.value).toBe('bottom-start')

    floatingAt.mockReturnValue(rect(0, 100, 100, 150))
    anchorAt.mockReturnValue(rect(0, 300))
    options.value = { placement: 'top-end', width: '18rem', offset: 8 }
    await tick()
    expect(api.style.value).toMatchObject({ 'position-area': 'block-start span-inline-start', 'width': '18rem', 'margin': '8px 0' })
    expect(api.placement.value).toBe('top-start')
    expect(anchor.style.getPropertyValue('anchor-name')).toBe(name)

    floatingAt.mockReturnValue(rect(40, 100, 20, 150))
    options.value = { placement: 'top' }
    await tick()
    expect(api.placement.value).toBe('top')

    floatingAt.mockReturnValue(rect(204, 300, 200, 150))
    options.value = { placement: 'right-start' }
    await tick()
    expect(api.style.value).toMatchObject({ 'position-area': 'inline-end span-block-end', 'position-try-fallbacks': 'flip-inline, flip-block, flip-inline flip-block', 'margin': '0 4px' })
    expect(api.style.value.width).toBeUndefined()
    expect(api.placement.value).toBe('right-start')

    floatingAt.mockReturnValue(rect(-210, 300, 200, 150))
    options.value = { placement: 'left-start' }
    await tick()
    expect(api.placement.value).toBe('left-start')

    floatingAt.mockReturnValue(rect(0, 300, 100, 150))
    anchorAt.mockReturnValue(rect(0, 100, 100, 30))
    options.value = { placement: 'bottom-end' }
    await tick()
    expect(api.placement.value).toBe('bottom-start')
    floatingAt.mockReturnValue(rect(-20, 300, 120, 150))
    api.update()
    expect(api.placement.value).toBe('bottom-end')
    options.value = {}
    await tick()
    expect(api.style.value['position-area']).toBe('block-end span-inline-end')

    open.value = false
    await tick()
    expect(anchor.style.getPropertyValue('anchor-name')).toBe(name)
    open.value = true
    await tick()
    expect(anchor.style.getPropertyValue('anchor-name')).toBe(name)
    expect(api.style.value['position-anchor']).toBe(name)
    wrapper.unmount()
    expect(anchor.style.getPropertyValue('anchor-name')).toBe(name)
    floating.remove()
    await tick()
    expect(anchor.style.getPropertyValue('anchor-name')).toBe('--own')
  })

  it('reads the side of a popup that is still sliding in', async () => {
    vi.stubGlobal('CSS', { supports: () => true })
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      fn()
      return 1
    })
    const anchor = document.createElement('button')
    const floating = document.createElement('div')
    document.body.append(anchor, floating)
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(100, 300, 100, 30))
    const floatingAt = vi.spyOn(floating, 'getBoundingClientRect').mockReturnValue(rect(100, 327, 200, 150))
    let api!: ReturnType<typeof useFloating>
    const wrapper = host(() => {
      api = useFloating(ref(anchor), ref(floating), ref(true), { placement: 'bottom-start' })
    })
    await tick()
    expect(api.placement.value).toBe('bottom-start')
    floatingAt.mockReturnValue(rect(100, 140, 200, 150))
    api.update()
    expect(api.placement.value).toBe('top-start')
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('keeps the anchor while the popup leaves and moves the name to a new anchor', async () => {
    vi.stubGlobal('CSS', { supports: () => true })
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      fn()
      return 1
    })
    const first = document.createElement('button')
    const second = document.createElement('button')
    document.body.append(first, second)
    const floating = document.createElement('div')
    document.body.append(floating)
    const anchor = ref<HTMLElement>(first)
    const open = ref(true)
    let api!: ReturnType<typeof useFloating>
    const wrapper = host(() => {
      api = useFloating(anchor, ref(floating), open)
    })
    await tick()
    const name = first.style.getPropertyValue('anchor-name')
    open.value = false
    await tick()
    expect(api.style.value['position-anchor']).toBe(name)
    expect(first.style.getPropertyValue('anchor-name')).toBe(name)

    anchor.value = second
    open.value = true
    await tick()
    expect(first.style.getPropertyValue('anchor-name')).toBe('')
    expect(second.style.getPropertyValue('anchor-name')).toBe(api.style.value['position-anchor'])
    wrapper.unmount()
    floating.remove()
    await tick()
    expect(second.style.getPropertyValue('anchor-name')).toBe('')
    vi.unstubAllGlobals()
  })

  it('mirrors the sides in RTL', async () => {
    const rtl = await place({ placement: 'bottom-start' }, rect(300, 100), undefined, 'rtl')
    expect(rtl.api.placement.value).toBe('bottom-end')
    const side = await place({ placement: 'right-start' }, rect(300, 100), undefined, 'rtl')
    expect(side.api.placement.value).toBe('left-start')
    rtl.wrapper.unmount()
    side.wrapper.unmount()
  })

  it('stays above a raised parent when it opens again', async () => {
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      fn()
      return 1
    })
    const parent = document.createElement('div')
    parent.style.position = 'fixed'
    parent.style.zIndex = '1300'
    const anchor = document.createElement('button')
    parent.append(anchor)
    document.body.append(parent)
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(100, 300))
    const floating = document.createElement('div')
    document.body.append(floating)
    let api!: ReturnType<typeof useFloating>
    const open = ref(true)
    const wrapper = host(() => {
      api = useFloating(ref(anchor), ref(floating), open)
    })
    await tick()
    floating.style.zIndex = api.style.value.zIndex ?? ''
    expect(api.style.value.zIndex).toBe('1301')

    for (const round of [1, 2, 3]) {
      open.value = false
      await tick()
      open.value = true
      await tick()
      floating.style.zIndex = api.style.value.zIndex ?? ''
      expect(api.style.value.zIndex, `open number ${round + 1}`).toBe('1301')
    }

    wrapper.unmount()
    parent.remove()
    floating.remove()
    vi.unstubAllGlobals()
  })

  it('rises above a raised parent and follows a new placement', async () => {
    const placement = ref<'bottom-start' | 'top-start'>('bottom-start')
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      fn()
      return 1
    })
    const parent = document.createElement('div')
    parent.style.position = 'relative'
    parent.style.zIndex = '50'
    const anchor = document.createElement('button')
    parent.append(anchor)
    document.body.append(parent)
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(100, 300))
    const floating = document.createElement('div')
    document.body.append(floating)
    let api!: ReturnType<typeof useFloating>
    const open = ref(true)
    const wrapper = host(() => {
      api = useFloating(ref(anchor), ref(floating), open, () => ({ placement: placement.value }))
    })
    await tick()
    expect(api.style.value.zIndex).toBe('51')
    placement.value = 'top-start'
    await tick()
    expect(api.placement.value).toBe('top-start')
    open.value = false
    await tick()
    placement.value = 'bottom-start'
    await tick()
    expect(api.placement.value).toBe('top-start')
    wrapper.unmount()
  })

  it('stands in place on the first paint and follows only what moves it', async () => {
    const frames = vi.fn(() => 1)
    vi.stubGlobal('requestAnimationFrame', frames)
    const observed: Element[] = []
    const disconnect = vi.fn()
    let resize = () => {}
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) {
        resize = callback
      }

      observe(el: Element) {
        observed.push(el)
      }

      disconnect = disconnect
    })
    const anchor = document.createElement('button')
    document.body.append(anchor)
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(100, 300))
    const floating = document.createElement('div')
    const option = document.createElement('div')
    floating.append(option)
    document.body.append(floating)
    let api!: ReturnType<typeof useFloating>
    const open = ref(true)
    const wrapper = host(() => {
      api = useFloating(ref(anchor), ref(floating), open)
    })
    await tick()
    expect(api.style.value.top).toBe('334px')
    expect(frames).not.toHaveBeenCalled()
    expect(observed).toEqual([floating, anchor])

    option.dispatchEvent(new Event('scroll'))
    expect(frames).not.toHaveBeenCalled()
    document.dispatchEvent(new Event('scroll'))
    expect(frames).toHaveBeenCalledTimes(1)
    resize()
    expect(frames).toHaveBeenCalledTimes(2)

    open.value = false
    await tick()
    expect(disconnect).toHaveBeenCalled()
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('goes without a resize observer and without elements', async () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const anchor = document.createElement('button')
    document.body.append(anchor)
    const floating = document.createElement('div')
    document.body.append(floating)
    const open = ref(true)
    const placed = host(() => useFloating(ref(anchor), ref(floating), open))
    const empty = host(() => useFloating(ref(null), ref(null), ref(true)))
    await tick()
    document.dispatchEvent(new Event('scroll'))
    placed.unmount()
    empty.unmount()
    vi.unstubAllGlobals()
  })

  it('waits for both elements', async () => {
    let api!: ReturnType<typeof useFloating>
    const wrapper = host(() => {
      api = useFloating(ref(null), ref(null), ref(false))
    })
    api.update()
    expect(api.style.value.top).toBe('0px')
    wrapper.unmount()
  })
})

describe('useScrollLock', () => {
  it('keeps the width of the scrollbar and locks once for many', async () => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(innerWidth - 15)
    const a = ref(true)
    const b = ref(true)
    const first = host(() => useScrollLock(a))
    const second = host(() => useScrollLock(b))
    await tick()
    expect(document.body.style.paddingRight).toBe('15px')
    a.value = false
    await tick()
    a.value = false
    expect(document.body.style.overflow).toBe('hidden')
    second.unmount()
    expect(document.body.style.overflow).toBe('')
    first.unmount()
  })
})

describe('useTheme', () => {
  it('gives the preset it applied', () => {
    applyPreset(createTheme(presets.material, {}))
    const theme = useTheme()
    theme.use(presets.material, false)
    expect(theme.get().name).toBe('material')
  })
})

describe('vRipple', () => {
  it('lifts a static host so the wave stays inside', async () => {
    const wrapper = mount(defineComponent({
      directives: { ripple: vRipple },
      template: '<button v-ripple style="position: static; --m-ripple: on">Go</button>',
    }), { attachTo: document.body })
    wrapper.element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    await nextTick()
    expect((wrapper.element as HTMLElement).style.position).toBe('relative')
    wrapper.unmount()
  })
})

describe('edges of the composables', () => {
  it('moves Shift+Tab from the box itself to the last element', async () => {
    const active = ref(false)
    const box = ref<HTMLElement>()
    const wrapper = host(() => {
      useFocusTrap(box, active, () => box.value)
    }, () => h('div', { ref: box, tabindex: -1, innerHTML: '<button>A</button><button id="z">Z</button>' }))
    active.value = true
    await tick()
    expect(document.activeElement).toBe(box.value)
    press('Tab', true)
    expect(document.activeElement?.id).toBe('z')
    wrapper.unmount()
  })

  it('knows when its own element is the one in fullscreen', async () => {
    const target = document.createElement('section')
    let current: Element | null = target
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => current })
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true })
    let api!: ReturnType<typeof useFullscreen>
    const wrapper = host(() => {
      api = useFullscreen(target)
    })
    await tick()
    expect(api.active.value).toBe(true)
    current = document.body
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(api.active.value).toBe(false)
    wrapper.unmount()
  })

  it('places below by default, centres in RTL and keeps a higher own layer', async () => {
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      fn()
      return 1
    })
    const anchor = document.createElement('button')
    anchor.style.direction = 'rtl'
    const parent = document.createElement('div')
    parent.style.zIndex = '5'
    parent.append(anchor)
    document.body.append(parent)
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 100, width: 100, height: 30, right: 200, bottom: 130 } as DOMRect)
    const floating = document.createElement('div')
    floating.style.zIndex = '100'
    document.body.append(floating)
    let api!: ReturnType<typeof useFloating>
    const placement = ref<'bottom' | undefined>(undefined)
    const wrapper = host(() => {
      api = useFloating(ref(anchor), ref(floating), ref(true), () => ({ placement: placement.value }))
    })
    await tick()
    expect(api.placement.value).toBe('bottom-end')
    expect(api.style.value.zIndex).toBeUndefined()
    placement.value = 'bottom'
    await tick()
    expect(api.placement.value).toBe('bottom')
    wrapper.unmount()
  })

  it('reuses one layer of waves', async () => {
    const wrapper = mount(defineComponent({
      directives: { ripple: vRipple },
      template: '<button v-ripple style="--m-ripple: on">Go</button>',
    }), { attachTo: document.body })
    wrapper.element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    wrapper.element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    expect(wrapper.element.querySelectorAll('.m-ripple')).toHaveLength(1)
    expect(wrapper.element.querySelectorAll('.m-ripple > span')).toHaveLength(2)
    wrapper.unmount()
  })

  it('stays quiet when storage throws', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const color = useColorMode()
    expect(() => color.set('dark')).not.toThrow()
    expect(() => color.restore()).not.toThrow()
    vi.restoreAllMocks()
    color.set('system')
  })
})
