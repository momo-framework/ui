import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import AsideRoom from '../src/components/AsideRoom.vue'
import Container from '../src/components/Container.vue'
import Panel from '../src/components/Panel.vue'
import ScrollBars from '../src/components/ScrollBars.vue'
import Textarea from '../src/components/Textarea.vue'

afterEach(() => vi.unstubAllGlobals())

function bars(node: () => ReturnType<typeof h>): number {
  return mount({ render: node }).findAllComponents(ScrollBars).length
}

describe('the bar of a panel', () => {
  it('stands where the body of the panel scrolls: filling a container or in the aside', () => {
    expect(bars(() => h(Container, { fill: true }, () => h(Panel, { fill: true }, () => 'text')))).toBe(1)
    expect(bars(() => h(Container, { fill: true }, () => h(Panel, null, () => h(Panel, { fill: true }, () => 'text'))))).toBe(1)
    expect(bars(() => h(AsideRoom, null, () => h(Panel, null, () => 'text')))).toBe(1)
    expect(bars(() => h(AsideRoom, null, () => h(Container, null, () => h(Panel, null, () => 'text'))))).toBe(1)
  })

  it('is absent where the page scrolls, in a panel of another panel of the aside and without the styles', () => {
    expect(bars(() => h(Panel, { fill: true }, () => 'text'))).toBe(0)
    expect(bars(() => h(Container, { fill: true }, () => h(Panel, null, () => 'text')))).toBe(0)
    expect(bars(() => h(AsideRoom, null, () => h(Panel, null, () => h(Panel, null, () => 'text'))))).toBe(1)
    expect(bars(() => h(AsideRoom, null, () => h(Panel, { unstyled: true }, () => 'text')))).toBe(0)
  })
})

describe('the room of the bar in a textarea', () => {
  function watched() {
    let resize = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) {
        resize = callback
      }

      observe() {}
      disconnect = disconnect
    })
    const field = mount(Textarea, { props: { modelValue: 'text', autosize: true }, attachTo: document.body })
    const el = field.find('textarea').element
    const size = { offset: 200, client: 200 }
    Object.defineProperty(el, 'offsetWidth', { configurable: true, get: () => size.offset })
    Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => size.client })
    return { field, el, size, resize: () => resize(), disconnect }
  }

  it('follows the bar as it comes and goes, and the height follows the width', async () => {
    const { field, el, size, resize, disconnect } = watched()
    el.style.border = '0px solid'
    resize()
    await nextTick()
    size.client = 185
    resize()
    expect(el.style.getPropertyValue('--_bar')).toBe('15px')
    size.client = 200
    resize()
    expect(el.style.getPropertyValue('--_bar')).toBe('0px')
    el.style.height = '1px'
    size.offset = 100
    size.client = 100
    resize()
    await nextTick()
    await nextTick()
    expect(el.style.height).not.toBe('1px')
    field.unmount()
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('does without an observer where the browser has none', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const field = mount(Textarea, { props: { modelValue: 'text' } })
    expect(field.find('textarea').element.value).toBe('text')
    expect(() => field.unmount()).not.toThrow()
  })
})
