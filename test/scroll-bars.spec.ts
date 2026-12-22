import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { ScrollArea } from '../src/index.ts'
import { holdsWhenMirrored, scrollAt, thumbOf } from '../src/lib/scroll-bars.ts'

interface Box { clientHeight?: number, scrollHeight?: number, clientWidth?: number, scrollWidth?: number }

const settle = async () => {
  await nextTick()
  await new Promise(resolve => requestAnimationFrame(resolve))
  await nextTick()
}

const area = async (box: Box, props: Record<string, unknown> = {}, style = 'overflow-x: auto; overflow-y: auto') => {
  const wrapper = mount(ScrollArea, { props, attrs: { style }, slots: { default: () => h('p', 'Orders') }, attachTo: document.body })
  const element = wrapper.element as HTMLElement
  const resize = async (next: Box) => {
    for (const [name, value] of Object.entries(next)) {
      Object.defineProperty(element, name, { configurable: true, value })
    }
    element.append(document.createElement('i'))
    await settle()
  }
  await resize(box)
  const track = (axis: string) => wrapper.find<HTMLElement>(`[data-part="track"][data-axis="${axis}"]`)
  return { wrapper, element, resize, track }
}

const press = (type: string, init: PointerEventInit) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, ...init })

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the geometry of a scroll bar', () => {
  it('gives the thumb the share of the content in view, no smaller than a finger can hold', () => {
    expect(thumbOf({ view: 200, full: 1000 }, 200, 0)).toEqual({ size: 40, offset: 0 })
    expect(thumbOf({ view: 200, full: 1000 }, 200, 800)).toEqual({ size: 40, offset: 160 })
    expect(thumbOf({ view: 200, full: 1000 }, 200, 9000)).toEqual({ size: 40, offset: 160 })
    expect(thumbOf({ view: 200, full: 100_000 }, 200, 0)?.size).toBe(24)
    expect(thumbOf({ view: 10, full: 100 }, 10, 90)).toEqual({ size: 5, offset: 5 })
    expect(thumbOf({ view: 20, full: 25 }, 20, 0)?.size).toBe(16)
    expect(thumbOf({ view: 200, full: 200.5 }, 200, 0)).toBeNull()
    expect(thumbOf({ view: 0, full: 500 }, 0, 0)).toBeNull()
  })

  it('turns a place on the track into a place of the content', () => {
    expect(scrollAt({ view: 200, full: 1000 }, 200, 40, 80)).toBe(400)
    expect(scrollAt({ view: 200, full: 1000 }, 200, 40, -5)).toBe(0)
    expect(scrollAt({ view: 200, full: 1000 }, 200, 40, 900)).toBe(800)
    expect(scrollAt({ view: 10, full: 1000 }, 10, 5, 2.5)).toBe(495)
    expect(scrollAt({ view: 10, full: 1000 }, 10, 5, 5)).toBe(990)
  })
})

describe('ScrollArea bars', () => {
  it('draws a bar for each direction that overflows, and none without an overflow', async () => {
    const { track, resize } = await area({ clientHeight: 200, scrollHeight: 1000, clientWidth: 300, scrollWidth: 300 })
    expect(track('block').attributes('style')).toContain('--_size: 40px')
    expect(track('inline').exists()).toBe(false)
    await resize({ scrollWidth: 900 })
    expect(track('inline').attributes('style')).toContain('--_far: 200px')
    await resize({ scrollHeight: 200, scrollWidth: 300 })
    expect(track('block').exists()).toBe(false)
  })

  it('draws no bar for a direction that does not scroll', async () => {
    const { track } = await area({ clientHeight: 200, scrollHeight: 1000 }, {}, 'overflow-x: hidden; overflow-y: hidden')
    expect(track('block').exists()).toBe(false)
  })

  it('makes up for the gap of a flex container', async () => {
    const column = await area({}, {}, 'overflow-x: auto; overflow-y: auto; display: flex; flex-direction: column; row-gap: 16px')
    expect(column.wrapper.get('.m-scroll-bars').attributes('style')).toContain('margin-block-start: -16px')
    const row = await area({}, {}, 'overflow-x: auto; overflow-y: auto; display: flex; flex-direction: row; column-gap: 12px')
    expect(row.wrapper.get('.m-scroll-bars').attributes('style')).toContain('margin-inline-start: -12px')
    const tight = await area({}, {}, 'overflow-x: auto; overflow-y: auto; display: flex; flex-direction: row')
    expect(tight.wrapper.get('.m-scroll-bars').attributes('style')).toMatch(/margin-inline-start: -?0px/)
    const tall = await area({}, {}, 'overflow-x: auto; overflow-y: auto; display: flex; flex-direction: column')
    expect(tall.wrapper.get('.m-scroll-bars').attributes('style')).toMatch(/margin-block-start: -?0px/)
  })

  it('shows itself while the content moves and rests after', async () => {
    const { wrapper, element, track } = await area({ clientHeight: 200, scrollHeight: 1000 }, { type: 'scroll' })
    vi.useFakeTimers()
    const bars = wrapper.get('.m-scroll-bars')
    expect(bars.attributes('data-type')).toBe('scroll')
    element.scrollTop = 400
    element.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(bars.attributes('data-scrolling')).toBe('')
    expect(track('block').attributes('style')).toContain('--_at: 80px')
    vi.advanceTimersByTime(800)
    await nextTick()
    expect(bars.attributes('data-scrolling')).toBeUndefined()
  })

  it.each([['ltr', 'block', 'clientY', 'top', 1], ['ltr', 'inline', 'clientX', 'left', 1], ['rtl', 'inline', 'clientX', 'left', -1]] as const)('moves the content with the thumb: %s, %s', async (direction, axis, coordinate, side, sign) => {
    const { element, track } = await area({ clientHeight: 200, scrollHeight: 200, clientWidth: 200, scrollWidth: 200, [axis === 'block' ? 'scrollHeight' : 'scrollWidth']: 1000 }, { orientation: 'both' }, `overflow-x: auto; overflow-y: auto; direction: ${direction}`)
    const bar = track(axis).element
    bar.setPointerCapture = vi.fn()
    bar.getBoundingClientRect = () => ({ top: 0, left: 0, right: 200, bottom: 200, width: 200, height: 200 }) as DOMRect
    const moved = vi.spyOn(element, 'scrollTo').mockImplementation(() => undefined)
    const at = (value: number) => ({ [coordinate]: direction === 'rtl' ? 200 - value : value })

    bar.dispatchEvent(press('pointermove', at(90)))
    bar.dispatchEvent(press('pointerdown', { ...at(90), button: 2 }))
    expect(moved).not.toHaveBeenCalled()

    bar.dispatchEvent(press('pointerdown', at(10)))
    await nextTick()
    expect(bar.hasAttribute('data-held')).toBe(true)
    bar.dispatchEvent(press('pointermove', at(90)))
    expect(moved.mock.lastCall).toEqual([{ [side]: sign * 400, behavior: 'instant' }])
    moved.mockClear()
    bar.dispatchEvent(press('pointerdown', { ...at(150), pointerId: 2 }))
    bar.dispatchEvent(press('pointermove', { ...at(150), pointerId: 2 }))
    bar.dispatchEvent(press('lostpointercapture', { pointerId: 2 }))
    expect(moved).not.toHaveBeenCalled()
    await nextTick()
    expect(bar.hasAttribute('data-held')).toBe(true)
    bar.dispatchEvent(press('lostpointercapture', {}))
    await nextTick()
    expect(bar.hasAttribute('data-held')).toBe(false)

    bar.dispatchEvent(press('pointerdown', at(120)))
    expect(moved.mock.lastCall).toEqual([{ [side]: sign * 500, behavior: 'instant' }])
  })

  it('leaves the bar to the browser where it is asked to, and in a list draws an item', () => {
    for (const props of [{ scrollbar: 'native' }, { scrollbar: 'thin' }, { scrollbar: 'hidden' }, { unstyled: true }] as const) {
      expect(mount(ScrollArea, { props }).find('.m-scroll-bars').exists()).toBe(false)
    }
    expect(mount(ScrollArea, { props: { as: 'ul' } }).get('.m-scroll-bars').element.tagName).toBe('LI')
  })

  it('follows the content without a ResizeObserver, and stops with the component', async () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const { wrapper, element, track } = await area({ clientHeight: 200, scrollHeight: 400 })
    expect(track('block').exists()).toBe(true)
    const text = element.querySelector('p')!.firstChild as Text
    Object.defineProperty(element, 'scrollHeight', { configurable: true, value: 800 })
    text.data = 'More orders'
    await settle()
    expect(track('block').attributes('style')).toContain('--_size: 50px')
    const removed = vi.spyOn(element, 'removeEventListener')
    wrapper.unmount()
    expect(removed).toHaveBeenCalledWith('scroll', expect.any(Function))
  })
})

describe('a bar in a mirrored scroller', () => {
  const mirrored = 'overflow-x: auto; overflow-y: auto; direction: rtl'
  const box = { clientHeight: 200, scrollHeight: 1000, clientWidth: 300, scrollWidth: 900 }

  it('trusts sticky of the browser where it holds, asks once', async () => {
    vi.resetModules()
    const fresh = await import('../src/lib/scroll-bars.ts')
    const made = vi.spyOn(document, 'createElement')
    expect([fresh.holdsWhenMirrored(), fresh.holdsWhenMirrored()]).toEqual([true, true])
    expect(made).toHaveBeenCalledOnce()
    made.mockRestore()
    expect(holdsWhenMirrored()).toBe(true)
  })

  it('leads the bar itself on every scroll where sticky does not hold, as in WebKit', async () => {
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { left: -(this.parentElement?.scrollLeft ?? 0) } as DOMRect
    })
    vi.resetModules()
    const vue = await import('@vue/test-utils')
    const { default: Fresh } = await import('../src/components/ScrollArea.vue')
    const wrapper = vue.mount(Fresh, { attrs: { style: mirrored }, slots: { default: 'Orders' }, attachTo: document.body })
    const element = wrapper.element as HTMLElement
    for (const [name, value] of Object.entries(box)) {
      Object.defineProperty(element, name, { configurable: true, value })
    }
    element.append(document.createElement('i'))
    await settle()
    const bars = element.querySelector<HTMLElement>('[data-scope="scroll-bars"]')!
    const xOf = () => bars.style.getPropertyValue('--_x')
    const before = xOf()
    element.scrollLeft = -100
    element.dispatchEvent(new Event('scroll'))
    await settle()
    expect(bars.style.insetInlineStart || 'auto').toBe('auto')
    expect([before, xOf()]).toEqual(['-300px', '-200px'])
    rect.mockRestore()
    wrapper.unmount()
  })
})
