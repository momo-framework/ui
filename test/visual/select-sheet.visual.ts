import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { nextTick } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, Select } from '../../src/index.ts'

const options = Array.from({ length: 30 }, (_, i) => ({ value: i, label: `Direction ${i + 1}`, group: i < 15 ? 'Adults' : 'Children' }))
const popup = () => document.querySelector<HTMLElement>('.m-select-popup')!
const search = () => popup().querySelector<HTMLInputElement>('input')!
const settle = async () => {
  await nextTick()
  await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})))
  await new Promise(resolve => setTimeout(resolve, 100))
}

const touch = (coarse: boolean) => {
  const real = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation(query => (query === '(pointer: coarse)' ? { matches: coarse } as MediaQueryList : real(query)))
}

const show = async (width: number, height: number, searchable = true) => {
  await page.viewport(width, height)
  applyPreset(createTheme(presets.soft))
  const wrapper = mount({ components: { Select }, setup: () => ({ options, searchable }), template: '<div style="padding: 45vh 16px 0"><Select :options="options" :model-value="[1]" multiple :searchable="searchable" aria-label="Directions" /></div>' }, { attachTo: document.body })
  await wrapper.get('[role=combobox]').trigger('click')
  await settle()
  return wrapper
}

afterEach(async () => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
  await page.viewport(1280, 720)
})

describe('a select on a phone', () => {
  it.each([[320, 568], [390, 700]])('is a window in the middle of a %ix%i screen', async (width, height) => {
    touch(true)
    const wrapper = await show(width, height)
    const box = popup().getBoundingClientRect()
    expect(box.left).toBeGreaterThan(0)
    expect(Math.abs(box.left + box.right - width)).toBeLessThanOrEqual(1)
    expect(Math.abs(box.top + box.bottom - height)).toBeLessThanOrEqual(1)
    expect(popup().querySelector('[data-part=title]')!.textContent).toBe('Directions')
    expect(popup().scrollWidth).toBeLessThanOrEqual(popup().clientWidth)
    wrapper.unmount()
  })

  it('waits for a tap on the search box before the keyboard, and keeps the box in sight', async () => {
    touch(true)
    const wrapper = await show(390, 700)
    expect(document.activeElement).not.toBe(search())
    popup().scrollTop = 600
    await settle()
    expect(search().getBoundingClientRect().top).toBeGreaterThanOrEqual(popup().getBoundingClientRect().top)
    expect(search().getBoundingClientRect().bottom).toBeLessThan(popup().getBoundingClientRect().top + 120)
    wrapper.unmount()
  })

  it('stands above the keyboard', async () => {
    touch(true)
    const view = Object.assign(new EventTarget(), { scale: 1, height: 380, width: 390, offsetTop: 0, offsetLeft: 0 })
    vi.spyOn(window, 'visualViewport', 'get').mockReturnValue(view as unknown as VisualViewport)
    const wrapper = await show(390, 700)
    const box = popup().getBoundingClientRect()
    expect(Math.round(box.bottom)).toBeLessThanOrEqual(380)
    expect(box.top).toBeGreaterThanOrEqual(0)
    wrapper.unmount()
  })

  it('closes with its button and gives the focus back', async () => {
    touch(true)
    const wrapper = await show(390, 700, false)
    popup().querySelector<HTMLElement>('[data-part=close]')!.click()
    await settle()
    expect(popup()).toBeNull()
    expect(document.activeElement).toBe(wrapper.get('[role=combobox]').element)
    wrapper.unmount()
  })

  it('stays next to its field on a wide screen', async () => {
    touch(false)
    const wide = await show(1280, 900)
    expect(document.activeElement).toBe(search())
    expect(Math.round(popup().getBoundingClientRect().bottom)).toBeLessThan(900)
    wide.unmount()
  })
})
