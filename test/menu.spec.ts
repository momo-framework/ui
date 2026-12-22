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

describe('Menu groups and links', () => {
  it('names each group by its heading and draws links as links', async () => {
    const onSelect = vi.fn()
    const wrapper = menu([
      { label: 'Profile', group: 'Account', href: '/profile' },
      { label: 'Help', group: 'Account', href: 'https://momo.example/help', target: '_blank' },
      { label: 'Old page', group: 'Account', href: '/old', disabled: true },
      { label: 'Compact', group: 'View', checked: true, kind: 'checkbox', onSelect },
      { label: 'Sign out' },
    ])
    await wrapper.find('#more').trigger('click')
    await tick()

    const groups = [...document.querySelectorAll('[role="menu"] [role="group"]')]
    expect(groups.map(group => document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent ?? null)).toEqual(['Account', 'View', null])
    const [profile, help, old] = [...document.querySelectorAll<HTMLAnchorElement>('a[role="menuitem"]')]
    expect(profile!.getAttribute('href')).toBe('/profile')
    expect(help!.getAttribute('rel')).toBe('noopener noreferrer')
    expect(old!.hasAttribute('href')).toBe(false)
    const disabledClick = new MouseEvent('click', { bubbles: true, cancelable: true })
    old!.dispatchEvent(disabledClick)
    expect(disabledClick.defaultPrevented).toBe(true)

    const compact = document.querySelector<HTMLElement>('[role="menuitemcheckbox"]')!
    expect(compact.getAttribute('aria-checked')).toBe('true')
    expect(compact.tagName).toBe('BUTTON')
    compact.click()
    expect(onSelect).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})

describe('Menu submenus', () => {
  const items = (onSelect = vi.fn()): MenuItem[] => [
    { label: 'Open' },
    { label: 'Share', icon: 'lucide:check', items: [{ label: 'Copy link', onSelect }, { label: 'Email' }] },
    { label: 'Pinned', checked: false },
    { label: 'Locked', disabled: true, items: [{ label: 'Hidden' }] },
    { label: 'Delete', tone: 'negative' },
  ]
  const menus = () => document.querySelectorAll('[role="menu"]')

  it('opens with the arrow toward the end, walks inside and goes back with the other arrow', async () => {
    const wrapper = menu(items())
    await wrapper.find('#more').trigger('click')
    await tick()
    await key('ArrowDown')
    const share = document.activeElement as HTMLElement
    expect(share.getAttribute('aria-haspopup')).toBe('menu')
    expect(share.getAttribute('aria-expanded')).toBe('false')

    await key('ArrowRight')
    await tick()
    expect(menus()).toHaveLength(2)
    expect(menus()[1]!.getAttribute('aria-label')).toBe('Share')
    expect(share.getAttribute('aria-expanded')).toBe('true')
    expect(focused()).toBe('Copy link')
    await key('ArrowDown')
    expect(focused()).toBe('Email')

    await key('ArrowLeft')
    await tick()
    expect(menus()).toHaveLength(1)
    expect(document.activeElement).toBe(share)

    await key('ArrowRight')
    await tick()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await tick()
    expect(menus()).toHaveLength(1)
    expect(document.activeElement).toBe(share)
    wrapper.unmount()
  })

  it('runs an item of the submenu, closes both menus and reports the choice', async () => {
    const onSelect = vi.fn()
    const wrapper = menu(items(onSelect))
    await wrapper.find('#more').trigger('click')
    await tick()
    ;(document.querySelector('[aria-haspopup="menu"][role="menuitem"]') as HTMLElement).click()
    await tick()
    ;(menus()[1]!.querySelector('[role="menuitem"]') as HTMLElement).click()
    await tick()

    expect(onSelect).toHaveBeenCalledOnce()
    expect(menus()).toHaveLength(0)
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ label: 'Copy link' })
    expect(document.activeElement?.id).toBe('more')
    wrapper.unmount()
  })

  it('opens on hover without taking the focus, closes when the pointer moves on and skips a disabled branch', async () => {
    const wrapper = menu(items())
    await wrapper.find('#more').trigger('click')
    await tick()
    const rows = () => [...menus()[0]!.querySelectorAll<HTMLElement>('[data-part="item"]')]
    rows()[1]!.dispatchEvent(new PointerEvent('pointerenter'))
    await tick()
    rows()[1]!.dispatchEvent(new PointerEvent('pointerenter'))
    await tick()
    expect(menus()).toHaveLength(2)
    expect(focused()).toBe('Open')

    rows()[3]!.dispatchEvent(new PointerEvent('pointerenter'))
    rows()[3]!.click()
    await tick()
    expect(menus()).toHaveLength(2)
    rows()[4]!.dispatchEvent(new PointerEvent('pointerenter'))
    await tick()
    expect(menus()).toHaveLength(1)
    wrapper.unmount()
  })

  it('closes both menus on a press outside and only the submenu on a press in the parent', async () => {
    const wrapper = menu(items())
    await wrapper.find('#more').trigger('click')
    await tick()
    await key('ArrowDown')
    await key('ArrowRight')
    await tick()
    expect(menus()).toHaveLength(2)
    menus()[0]!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }))
    await tick()
    expect(menus()).toHaveLength(1)

    menus()[0]!.querySelector<HTMLElement>('[aria-haspopup="menu"]')!.focus()
    await key('ArrowRight')
    await tick()
    expect(menus()).toHaveLength(2)
    wrapper.find('#more').element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }))
    await tick()
    expect(menus()).toHaveLength(1)

    menus()[0]!.querySelector<HTMLElement>('[aria-haspopup="menu"]')!.focus()
    await key('ArrowRight')
    await tick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }))
    await tick()
    expect(menus()).toHaveLength(0)
    wrapper.unmount()
  })

  it('opens toward the start of the line in a right-to-left page', async () => {
    document.documentElement.style.direction = 'rtl'
    const wrapper = menu(items())
    await wrapper.find('#more').trigger('click')
    await tick()
    await key('ArrowDown')
    await key('ArrowLeft')
    await tick()
    expect(menus()).toHaveLength(2)
    await key('ArrowRight')
    await tick()
    expect(menus()).toHaveLength(1)
    document.documentElement.style.direction = ''
    wrapper.unmount()
  })

  it('puts the submenu on the inline end side: right in LTR, left in RTL', async () => {
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      fn()
      return 1
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 400, top: 100, right: 500, bottom: 130, width: 100, height: 30, x: 400, y: 100 } as DOMRect)
    const sideOf = async (dir: string) => {
      document.documentElement.style.direction = dir
      const wrapper = menu(items())
      await wrapper.find('#more').trigger('click')
      await tick()
      await key('ArrowDown')
      await key(dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
      await tick()
      const left = Number.parseInt(document.querySelectorAll<HTMLElement>('[role="menu"]')[1]!.style.left, 10)
      wrapper.unmount()
      return left
    }
    expect(await sideOf('ltr')).toBe(504)
    expect(await sideOf('rtl')).toBe(396)
    document.documentElement.style.direction = ''
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
})

describe('Menu items that change while open', () => {
  it('keeps the open submenu and the focus with the same action after an item is put before it', async () => {
    const share: MenuItem = { label: 'Share', items: [{ label: 'Link' }, { label: 'Email' }] }
    const items: MenuItem[] = [{ label: 'Edit' }, share, { label: 'Delete' }]
    const wrapper = menu(items)
    await wrapper.find('#more').trigger('click')
    await tick()
    await key('ArrowDown')
    await key('ArrowRight')
    await tick()
    expect(focused()).toBe('Link')
    await wrapper.setProps({ items: [{ label: 'New' }, ...items] })
    await tick()
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(2)
    expect(document.querySelectorAll('[role="menu"]')[1]!.textContent).toContain('Email')
    await key('ArrowLeft')
    await tick()
    expect(focused()).toBe('Share')
    await wrapper.setProps({ items: [{ id: 'x', label: 'Other' }] })
    await tick()
    expect(focused()).toBe('Other')
    wrapper.unmount()
  })

  it('follows an action by id or by label when the items are made anew', async () => {
    const wrapper = menu([{ id: 'a', label: 'Edit' }, { label: 'Copy' }, { label: 'Paste' }])
    await wrapper.find('#more').trigger('click')
    await tick()
    await key('ArrowDown')
    expect(focused()).toBe('Copy')
    await wrapper.setProps({ items: [{ id: 'a', label: 'Edit' }, { label: 'Cut' }, { label: 'Copy' }, { label: 'Paste' }] })
    await tick()
    expect(focused()).toBe('Copy')
    await key('ArrowUp')
    await key('ArrowUp')
    expect(focused()).toBe('Edit')
    await wrapper.setProps({ items: [{ label: 'Cut' }, { id: 'a', label: 'Bearbeiten' }] })
    await tick()
    expect(focused()).toBe('Bearbeiten')
    await wrapper.setProps({ items: [{ label: 'Off', disabled: true }] })
    await tick()
    expect(wrapper.find('[tabindex="0"][data-index]').exists()).toBe(false)
    wrapper.unmount()
  })
})
