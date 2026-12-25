import { mount } from '@vue/test-utils'
import { page } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import type { Component } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, AppShell, Container, Panel, Textarea } from '../../src/index.ts'

const frames = async (count = 4) => {
  for (let at = 0; at < count; at++) {
    await new Promise(resolve => requestAnimationFrame(resolve))
    await nextTick()
  }
}

const height = ref(50)
const lines = () => h('div', { style: { flex: 'none', height: `${height.value}px` } }, 'Orders')
const show = async (component: Component) => {
  applyPreset(createTheme(presets.material))
  await page.viewport(1200, 700)
  height.value = 50
  const wrapper = mount(component, { global: { stubs: { transition: false } }, attachTo: document.body })
  await frames()
  return wrapper.element as HTMLElement
}

const keepsWidth = async (box: HTMLElement) => {
  const width = box.clientWidth
  expect(box.querySelector(':scope > .m-scroll-bars')).not.toBeNull()
  expect(getComputedStyle(box).scrollbarWidth).toBe('none')
  expect(box.querySelector('[data-part="track"]')).toBeNull()
  height.value = 3000
  await frames()
  expect(box.clientWidth).toBe(width)
  expect(box.scrollHeight).toBeGreaterThan(box.clientHeight)
  expect(box.scrollWidth).toBe(width)
  const bar = box.querySelector('[data-part="track"][data-axis="block"]')!.getBoundingClientRect()
  const frame = box.getBoundingClientRect()
  expect(Math.abs(bar.right - frame.right)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(bar.top - frame.top)).toBeLessThanOrEqual(1.5)
}

afterEach(async () => {
  await page.viewport(800, 1200)
})

describe('places that scroll inside a shell and a full page', () => {
  it('the navigation of the shell keeps its width', async () => {
    const root = await show(defineComponent({ render: () => h(AppShell, null, { nav: lines, default: () => 'Page' }) }))
    await keepsWidth(root.querySelector<HTMLElement>('[data-part="nav"]')!)
  })

  it('the aside of the shell keeps its width with loose content', async () => {
    const root = await show(defineComponent({ render: () => h(AppShell, null, { aside: lines, default: () => 'Page' }) }))
    await keepsWidth(root.querySelector<HTMLElement>('[data-part="aside"]')!)
  })

  it('the panel in the aside of the shell keeps its width', async () => {
    const root = await show(defineComponent({ render: () => h(AppShell, null, { aside: () => h(Panel, { title: 'Order' }, lines), default: () => 'Page' }) }))
    await keepsWidth(root.querySelector<HTMLElement>('.m-panel > [data-part="body"]')!)
  })

  it('a filling panel of a filling container keeps its width', async () => {
    const root = await show(defineComponent({ render: () => h(Container, { fill: true }, () => h(Panel, { title: 'Order', fill: true }, lines)) }))
    await keepsWidth(root.querySelector<HTMLElement>('.m-panel > [data-part="body"]')!)
  })
})

describe('the native bar of a textarea', () => {
  it('stands in the padding, so the text does not wrap again when the bar comes', async () => {
    const wrapper = mount(Textarea, { props: { modelValue: 'One line', rows: 2 }, attrs: { style: 'width: 300px' }, attachTo: document.body })
    await frames()
    const area = wrapper.element as HTMLTextAreaElement
    const room = () => {
      const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(area)
      return area.clientWidth - Number.parseFloat(paddingInlineStart) - Number.parseFloat(paddingInlineEnd)
    }
    const before = room()
    await wrapper.setProps({ modelValue: 'Line\n'.repeat(40) })
    await frames()
    expect(room()).toBe(before)
    await wrapper.setProps({ modelValue: 'One line' })
    await frames()
    expect(room()).toBe(before)
    expect(area.style.getPropertyValue('--_bar')).toBe('0px')
  })
})
