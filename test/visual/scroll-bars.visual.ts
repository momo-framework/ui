import { mount } from '@vue/test-utils'
import { commands, server, userEvent } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, DataTable, ScrollArea } from '../../src/index.ts'

const frames = async (count = 3) => {
  for (let at = 0; at < count; at++) {
    await new Promise(resolve => requestAnimationFrame(resolve))
    await nextTick()
  }
}

const area = async (props: Record<string, unknown>, content: string, style = 'width: 300px; height: 200px') => {
  applyPreset(createTheme(presets.material))
  const wrapper = mount(ScrollArea, { props: { type: 'always', ...props }, attrs: { style }, slots: { default: content }, attachTo: document.body })
  await frames()
  return wrapper.element as HTMLElement
}
const track = (box: Element, axis: string) => box.querySelector<HTMLElement>(`[data-part="track"][data-axis="${axis}"]`)!
const thumb = (box: Element, axis: string) => track(box, axis).firstElementChild as HTMLElement
const near = (value: number, wanted: number, by = 1.5) => expect(Math.abs(value - wanted), `${value} is not ${wanted}`).toBeLessThanOrEqual(by)

const LONG = '<div style="height: 1000px; width: 100%">Long</div>'
const WIDE = '<div style="height: 1000px; width: 900px">Wide</div>'

afterEach(() => {
  document.documentElement.dir = ''
  document.body.style.zoom = ''
})

describe('scroll bars over the content', () => {
  it('take no width from the content, with an overflow and without', async () => {
    applyPreset(createTheme(presets.material))
    const height = ref(50)
    const wrapper = mount(defineComponent({ render: () => h(ScrollArea, { type: 'always', style: 'width: 300px; height: 200px' }, () => h('div', { style: { height: `${height.value}px` } }, 'Orders')) }), { attachTo: document.body })
    await frames()
    const box = wrapper.element as HTMLElement
    for (const [wanted, bar] of [[50, false], [1000, true], [40, false]] as const) {
      height.value = wanted
      await frames()
      expect(box.clientWidth).toBe(300)
      expect(track(box, 'block') !== null).toBe(bar)
      expect(box.scrollHeight).toBe(Math.max(200, wanted))
    }
  })

  for (const [dir, zoom] of [['ltr', 1], ['rtl', 1], ['ltr', 1.25], ['rtl', 1.25]] as const) {
    for (const [name, style] of Object.entries({
      plain: '',
      padded: '; padding: 20px 30px; border: 3px solid',
      column: '; display: flex; flex-direction: column; gap: 16px; padding: 10px',
      row: '; display: flex; gap: 16px; padding: 10px',
      placed: '; position: relative; padding: 12px; margin: 40px',
    })) {
      it(`stay at the edges while the content moves: ${name}, ${dir}, zoom ${zoom}`, async () => {
        document.documentElement.dir = dir
        document.body.style.zoom = String(zoom)
        const rectOf = (element: Element) => {
          const { top, bottom, left, right, height } = element.getBoundingClientRect()
          return { top: top / zoom, bottom: bottom / zoom, left: left / zoom, right: right / zoom, height: height / zoom }
        }
        const box = await area({ orientation: 'both' }, WIDE.replace('width: 900px', 'width: 900px; flex: none'), `width: 300px; height: 200px${style}`)
        for (const [top, left] of [[0, 0], [300, 200], [5000, 5000]] as const) {
          box.scrollTo(dir === 'rtl' ? -left : left, top)
          await frames()
          expect(box.scrollWidth).toBeLessThanOrEqual(961)
          const frame = rectOf(box)
          const edge = { top: frame.top + box.clientTop, left: frame.left + box.clientLeft }
          const block = rectOf(track(box, 'block'))
          const inline = rectOf(track(box, 'inline'))
          near(block.top, edge.top)
          near(block.height, box.clientHeight - 10)
          near(dir === 'rtl' ? block.left : block.right, dir === 'rtl' ? edge.left : edge.left + box.clientWidth)
          near(inline.bottom, edge.top + box.clientHeight)
          near(dir === 'rtl' ? inline.right : inline.left, dir === 'rtl' ? edge.left + box.clientWidth : edge.left)
          near(rectOf(thumb(box, 'block')).top - block.top - 2, box.scrollTop / (box.scrollHeight - box.clientHeight) * (block.height - thumb(box, 'block').offsetHeight - 4), 2)
        }
        near(rectOf(thumb(box, 'block')).bottom, rectOf(track(box, 'block')).bottom - 2, 2)
        const last = rectOf(thumb(box, 'inline'))
        near(dir === 'rtl' ? last.left : last.right, dir === 'rtl' ? rectOf(track(box, 'inline')).left + 2 : rectOf(track(box, 'inline')).right - 2, 2)
      })
    }
  }

  it('scroll by the thumb and by a press on the track, and leave the wheel to the browser', async () => {
    const box = await area({}, LONG)
    const bar = track(box, 'block')
    await userEvent.click(bar, { position: { x: 5, y: 150 } })
    await frames()
    near(box.scrollTop, 800 * (150 - 20) / 160, 8)
    await userEvent.dragAndDrop(bar, bar, { sourcePosition: { x: 5, y: 150 }, targetPosition: { x: 5, y: 50 } })
    await frames()
    near(box.scrollTop, 800 * (50 - 20) / 160, 8)
  })

  it('stand over the last column of a table without taking it', async () => {
    applyPreset(createTheme(presets.material))
    const rows = Array.from({ length: 40 }, (_, id) => ({ id, name: `Visit ${id}` }))
    const wrapper = mount(DataTable, { props: { rows, rowKey: 'id', columns: [{ key: 'name', label: 'Name' }], stickyHeader: true }, attrs: { style: 'height: 200px; width: 400px' }, attachTo: document.body })
    await frames()
    const box = wrapper.element as HTMLElement
    expect(box.querySelector('table')!.getBoundingClientRect().width).toBe(398)
    const frame = box.getBoundingClientRect()
    const bar = track(box, 'block').getBoundingClientRect()
    near(bar.top, frame.top + 1)
    near(bar.right, frame.right - 1)
  })

  it.runIf(server.browser === 'chromium')('give the place back to the system bars in forced colors, where the drawn thumb could vanish', async () => {
    const box = await area({}, LONG)
    expect(getComputedStyle(box).scrollbarWidth).toBe('none')
    await (commands as unknown as { forcedColors: (active: boolean) => Promise<void> }).forcedColors(true)
    try {
      expect(getComputedStyle(box).scrollbarWidth).toBe('auto')
      expect(getComputedStyle(box.querySelector('.m-scroll-bars')!).display).toBe('none')
      const plain = document.createElement('div')
      plain.style.cssText = 'width: 300px; height: 200px; overflow: auto'
      plain.innerHTML = LONG
      document.body.append(plain)
      expect(box.offsetWidth - box.clientWidth).toBe(plain.offsetWidth - plain.clientWidth)
      plain.remove()
    }
    finally {
      await (commands as unknown as { forcedColors: (active: boolean) => Promise<void> }).forcedColors(false)
    }
  })
})
