import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import type { MenuItem } from '../src/index.ts'
import { Menu } from '../src/index.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const menu = (items: MenuItem[]) => mount(Menu, {
  attachTo: document.body,
  props: { items, label: 'Actions' },
  slots: { trigger: `<template #trigger="{ props }"><button id="more" v-bind="props">More</button></template>` },
})

const key = async (key: string) => {
  document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  await nextTick()
}

const focused = () => document.activeElement?.textContent?.trim()

describe('Menu keyboard', () => {
  it('walks up, jumps to the ends, finds by the first letter and leaves on Tab', async () => {
    const wrapper = menu([{ label: 'Edit', shortcut: 'E', icon: 'lucide:check' }, { label: 'Export' }, { label: 'Merge', disabled: true }, { label: 'Archive' }])
    await wrapper.find('#more').trigger('keydown', { key: 'ArrowUp' })
    await tick()
    expect(focused()).toBe('Archive')
    await key('ArrowUp')
    expect(focused()).toBe('Export')
    await key('Home')
    expect(focused()).toBe('EditE')
    await key('End')
    expect(focused()).toBe('Archive')
    await key('e')
    expect(focused()).toBe('EditE')
    await key('E')
    expect(focused()).toBe('Export')
    await key('z')
    expect(focused()).toBe('Export')
    await key('Shift')
    expect(focused()).toBe('Export')
    await key('Tab')
    await tick()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    expect(document.activeElement?.id).not.toBe('more')
    wrapper.unmount()
  })

  it('opens at the checked item, moves the active one under the pointer and ignores disabled items', async () => {
    const chosen = vi.fn()
    const wrapper = menu([{ label: 'Day', checked: false }, { label: 'Night', checked: true, onSelect: chosen }, { label: 'Off', checked: false, disabled: true }])
    await wrapper.find('#more').trigger('click')
    await tick()
    expect(focused()).toBe('Night')
    const items = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
    items[0]!.dispatchEvent(new PointerEvent('pointerenter'))
    items[2]!.dispatchEvent(new PointerEvent('pointerenter'))
    await nextTick()
    expect(items[0]!.getAttribute('tabindex')).toBe('0')
    items[2]!.click()
    await tick()
    expect(document.querySelector('[role="menu"]')).not.toBeNull()
    await wrapper.find('#more').trigger('keydown', { key: 'Enter' })
    await wrapper.find('#more').trigger('click')
    await tick()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    expect(document.activeElement?.id).toBe('more')
    wrapper.unmount()
  })

  it('stays calm when every item is disabled', async () => {
    const wrapper = menu([{ label: 'One', disabled: true }])
    await wrapper.find('#more').trigger('click')
    await tick()
    document.querySelector<HTMLElement>('[role="menu"]')!.focus()
    await key('ArrowDown')
    await key('Home')
    await key('o')
    expect(document.querySelector('[role="menuitem"]')!.getAttribute('tabindex')).toBe('-1')
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await tick()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    wrapper.unmount()
  })
})
