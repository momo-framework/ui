import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import type { Component, VNode } from 'vue'
import Combobox from '../../src/components/Combobox.vue'
import DatePicker from '../../src/components/DatePicker.vue'
import DateRangePicker from '../../src/components/DateRangePicker.vue'
import Dialog from '../../src/components/Dialog.vue'
import HoverCard from '../../src/components/HoverCard.vue'
import Menu from '../../src/components/Menu.vue'
import Popover from '../../src/components/Popover.vue'
import Select from '../../src/components/Select.vue'
import TimePicker from '../../src/components/TimePicker.vue'
import Tooltip from '../../src/components/Tooltip.vue'

const POPUPS = '.m-select-popup, .m-menu-popup, .m-popover-popup, .m-tooltip-content, .m-hover-card-content'
const DRIFT_PX = 14

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.documentElement.dir = 'ltr'
  document.querySelectorAll(POPUPS).forEach(el => el.remove())
  window.scrollTo(0, 0)
})

const frame = () => new Promise<number>(resolve => requestAnimationFrame(resolve))
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const popups = () => [...document.querySelectorAll<HTMLElement>(POPUPS)].filter(el => el.offsetWidth > 0)
const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

const options = [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }, { value: 3, label: 'Three' }]
const button = (slot: { props?: Record<string, unknown> }) => h('button', { ...slot.props, id: 'trigger', type: 'button', style: 'inline-size: 160px; block-size: 36px' }, 'Trigger')

const PARTS: Record<string, () => VNode> = {
  Select: () => h(Select, { options, modelValue: 1, style: 'inline-size: 240px' }),
  Combobox: () => h(Combobox, { options, modelValue: null, style: 'inline-size: 240px' }),
  Menu: () => h(Menu, { items: [{ label: 'Open' }, { label: 'Remove' }] }, { trigger: button }),
  Popover: () => h(Popover, { title: 'Title' }, { trigger: button, default: () => h('p', 'Body of the popover') }),
  DatePicker: () => h(DatePicker as Component, { modelValue: '2026-12-23' }),
  DateRangePicker: () => h(DateRangePicker as Component, { modelValue: null }),
  TimePicker: () => h(TimePicker as Component, { modelValue: 600 }),
  HoverCard: () => h(HoverCard as Component, { delay: 0 }, { default: () => button({}), content: () => h('p', 'Card') }),
  Tooltip: () => h(Tooltip as Component, { text: 'Tip', delay: 0 }, { default: () => button({}) }),
}

const PLACES: Record<string, { css: string, dialog?: boolean, rtl?: boolean }> = {
  'under its field': { css: 'position: absolute; inset-block-start: 300px; inset-inline-start: 250px' },
  'over its field': { css: 'position: absolute; inset-block-start: 1140px; inset-inline-start: 250px' },
  'from right to left': { css: 'position: absolute; inset-block-start: 300px; inset-inline-start: 250px', rtl: true },
  'in a dialog': { css: 'padding: 20px', dialog: true },
}

function draw(inner: () => VNode | VNode[], css = PLACES['under its field']!.css, dialog = false) {
  const here = () => h('div', { id: 'place', style: css }, inner())
  wrapper = mount(defineComponent({ setup: () => () => dialog ? h(Dialog, { open: true, title: 'Dialog' }, { default: here }) : here() }), { global: { stubs: { transition: false } }, attachTo: document.body })
}

async function show(name: string): Promise<HTMLElement> {
  const place = document.querySelector<HTMLElement>('#place')!
  const field = place.querySelector<HTMLElement>('#trigger, [data-part="trigger"], button[aria-haspopup], input, button')!
  if (name === 'HoverCard' || name === 'Tooltip') {
    field.parentElement!.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    field.parentElement!.dispatchEvent(new MouseEvent('mouseenter'))
  }
  else if (name === 'Combobox') {
    ;(field as HTMLInputElement).value = 'T'
    field.dispatchEvent(new Event('input', { bubbles: true }))
  }
  else {
    (name.endsWith('Picker') ? [...place.querySelectorAll('button')].at(-1)! : field).click()
  }
  await expect.poll(() => popups().length, { timeout: 3000 }).toBeGreaterThan(0)
  await wait(500)
  return popups().at(-1)!
}

async function leavesInPlace(popup: HTMLElement, close: () => unknown) {
  const size = [popup.offsetWidth, popup.offsetHeight]
  const from = popup.getBoundingClientRect()
  close()
  await nextTick()
  let frames = 0
  while (popup.isConnected && popup.offsetWidth > 0 && frames < 90) {
    const at = popup.getBoundingClientRect()
    expect([popup.offsetWidth, popup.offsetHeight], `size in frame ${frames}`).toEqual(size)
    expect(Math.abs(at.left + at.width / 2 - from.left - from.width / 2), `sideways in frame ${frames}`).toBeLessThan(DRIFT_PX)
    expect(Math.min(Math.abs(at.top - from.top), Math.abs(at.bottom - from.bottom)), `up or down in frame ${frames}`).toBeLessThan(DRIFT_PX)
    frames++
    await frame()
  }
  expect(frames).toBeGreaterThan(1)
  expect(frames).toBeLessThan(90)
}

describe('a popup leaves where it stood', () => {
  for (const name of Object.keys(PARTS)) {
    for (const [where, { css, dialog, rtl }] of Object.entries(PLACES)) {
      it(`${name} ${where}`, async () => {
        document.documentElement.dir = rtl ? 'rtl' : 'ltr'
        draw(PARTS[name]!, css, dialog)
        await wait(dialog ? 500 : 50)
        await leavesInPlace(await show(name), escape)
      })
    }
  }

  it('when the choice hides its field', async () => {
    const there = ref(true)
    draw(() => h('div', { style: { display: there.value ? 'block' : 'none' } }, [h(Menu, { items: [{ label: 'Remove', onSelect: () => (there.value = false) }] }, { trigger: button })]))
    const popup = await show('Menu')
    await leavesInPlace(popup, () => popup.querySelector<HTMLElement>('[data-index="0"]')!.click())
  })

  it('when the choice moves and widens its field', async () => {
    const wide = ref(false)
    draw(() => [h('div', { style: { height: wide.value ? '80px' : '0px' } }), h(Select, { options, 'modelValue': 1, 'style': { inlineSize: wide.value ? '400px' : '240px' }, 'onUpdate:modelValue': () => (wide.value = true) })])
    const popup = await show('Select')
    await leavesInPlace(popup, () => popup.querySelectorAll<HTMLElement>('[role="option"]')[1]!.click())
  })

  it('on a scrolled page, and opens at its field again', async () => {
    draw(() => h('div', { style: 'block-size: 4000px; padding-block-start: 600px' }, [PARTS.Select!()]))
    window.scrollTo(0, 500)
    const former = await show('Select')
    const at = former.getBoundingClientRect()
    await leavesInPlace(former, escape)
    const next = (await show('Select')).getBoundingClientRect()
    expect([next.left, next.top, next.width]).toEqual([at.left, at.top, at.width])
  })
})

describe('closing a popup', () => {
  for (const name of ['Select', 'Menu', 'Popover']) {
    it(`${name} gives the focus back and does not scroll the page to its field`, async () => {
      draw(() => h('div', { style: 'block-size: 4000px' }, [PARTS[name]!()]))
      await show(name)
      window.scrollTo(0, 420)
      await wait(100)
      escape()
      await wait(300)
      expect(window.scrollY).toBe(420)
      expect(document.activeElement).toBe(document.querySelector('#trigger, [data-part="trigger"]'))
    })
  }
})
