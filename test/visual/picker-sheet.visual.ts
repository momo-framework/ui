import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { nextTick } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, DatePicker, DateRangePicker, TimePicker, TimeRangePicker } from '../../src/index.ts'

const pickers = { TimePicker, TimeRangePicker, DatePicker, DateRangePicker }
const popup = () => document.querySelector<HTMLElement>('.m-popover-popup')!
const settle = async () => {
  await nextTick()
  await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})))
  await new Promise(resolve => setTimeout(resolve, 100))
}

const show = async (name: keyof typeof pickers, width: number, height: number, onClick = () => {}) => {
  await page.viewport(width, height)
  applyPreset(createTheme(presets.soft))
  const wrapper = mount({ components: pickers, setup: () => ({ onClick }), template: `<button id="under" style="position: fixed; inset: 0 auto auto 0; inline-size: 100%; block-size: 60px" @click="onClick">Under</button><div style="margin-block-start: 45vh"><${name} /></div>` }, { attachTo: document.body })
  await wrapper.get('[aria-haspopup]').trigger('click')
  await settle()
  return wrapper
}

afterEach(async () => {
  document.body.innerHTML = ''
  await page.viewport(1280, 720)
})

describe('a date or time picker on a phone', () => {
  it.each(Object.keys(pickers) as (keyof typeof pickers)[])('shows %s in the middle of the screen', async (name) => {
    for (const [width, height] of [[320, 568], [390, 700]] as const) {
      const wrapper = await show(name, width, height)
      const box = popup().getBoundingClientRect()
      expect(box.left).toBeGreaterThan(0)
      expect(Math.abs(box.left + box.right - width)).toBeLessThanOrEqual(1)
      expect(Math.abs(box.top + box.bottom - height)).toBeLessThanOrEqual(1)
      expect(box.top).toBeGreaterThanOrEqual(0)
      expect(popup().scrollHeight).toBeLessThanOrEqual(popup().clientHeight)
      expect(popup().scrollWidth).toBeLessThanOrEqual(popup().clientWidth)
      wrapper.unmount()
    }
  })

  it('scrolls and stays inside a phone held sideways', async () => {
    const wrapper = await show('TimeRangePicker', 700, 340)
    const box = popup().getBoundingClientRect()
    expect(box.top).toBeGreaterThanOrEqual(0)
    expect(Math.round(box.bottom)).toBeLessThanOrEqual(340)
    wrapper.unmount()
  })

  it('stands above the keyboard and scrolls in the room that is left', async () => {
    const view = Object.assign(new EventTarget(), { scale: 1, height: 400, width: 390, offsetTop: 0, offsetLeft: 0 })
    vi.spyOn(window, 'visualViewport', 'get').mockReturnValue(view as unknown as VisualViewport)
    const wrapper = await show('TimeRangePicker', 390, 700)
    const box = popup().getBoundingClientRect()
    expect(Math.round(box.bottom)).toBeLessThanOrEqual(400)
    expect(box.top).toBeGreaterThanOrEqual(0)
    view.height = 700
    view.dispatchEvent(new Event('resize'))
    const freed = popup().getBoundingClientRect()
    expect(Math.abs(freed.top + freed.bottom - 700)).toBeLessThanOrEqual(1)
    wrapper.unmount()
    vi.restoreAllMocks()
  })

  it('closes on a tap outside and keeps that tap from the page', async () => {
    let clicks = 0
    const wrapper = await show('TimePicker', 390, 700, () => clicks++)
    await page.elementLocator(document.querySelector('#under')!).click({ position: { x: 20, y: 20 } })
    await settle()
    expect(popup()).toBeNull()
    expect(clicks).toBe(0)
    await page.elementLocator(document.querySelector('#under')!).click({ position: { x: 20, y: 20 } })
    expect(clicks).toBe(1)
    wrapper.unmount()
  })

  it('stays next to its field on a wide screen', async () => {
    const wrapper = await show('TimePicker', 1280, 900)
    expect(popup().getBoundingClientRect().width).toBeLessThan(500)
    wrapper.unmount()
  })
})
