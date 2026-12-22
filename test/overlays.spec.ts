import { config as vtu, flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { sheet } from './sheets.ts'
import { keepReachable } from '../src/composables/inert.ts'
import { Alert, Button as MButton, CONFIG, createConfig, Dialog as MDialog, HoverCard, Menu, Select, Tabs, ToastViewport, Tooltip, useToast, useConfig } from '../src/index.ts'

vtu.global.provide = { [CONFIG as symbol]: useConfig() }

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

describe('Dialog', () => {
  const App = defineComponent({
    components: { MDialog, MButton },
    setup: () => ({ open: ref(false) }),
    template: `
      <MButton id="opener" @click="open = true">Transfer</MButton>
      <MDialog v-model:open="open" title="Transfer the call" description="To a free doctor">
        <input id="first">
        <template #footer="{ close }"><MButton @click="close">Cancel</MButton></template>
      </MDialog>`,
  })

  it('is a labelled modal that takes the focus, locks the page and gives the focus back', async () => {
    const wrapper = mount(App, { attachTo: document.body })
    const opener = wrapper.find('#opener').element as HTMLElement
    opener.focus()
    await wrapper.find('#opener').trigger('click')
    await tick()

    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toContain('Transfer the call')
    expect(document.getElementById(dialog.getAttribute('aria-describedby')!)?.textContent).toBe('To a free doctor')
    expect(document.body.style.overflow).toBe('hidden')
    expect(dialog.contains(document.activeElement)).toBe(true)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await tick()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(opener)
    wrapper.unmount()
  })

  it('separates the header from a scrolled body, and a side panel always', async () => {
    const wrapper = mount(App, { attachTo: document.body })
    await wrapper.find('#opener').trigger('click')
    await tick()
    const header = document.querySelector<HTMLElement>('[data-scope=\'dialog\'][data-part=\'header\']')!
    const body = document.querySelector<HTMLElement>('[data-scope=\'dialog\'][data-part=\'body\']')!

    expect(header.hasAttribute('data-scrolled')).toBe(false)
    body.scrollTop = 40
    body.dispatchEvent(new Event('scroll'))
    await tick()
    expect(header.hasAttribute('data-scrolled')).toBe(true)
    body.scrollTop = 0
    body.dispatchEvent(new Event('scroll'))
    await tick()
    expect(header.hasAttribute('data-scrolled')).toBe(false)

    const css = sheet('components/dialog.css')
    expect(css).toMatch(/\[data-part='header'\]\[data-scrolled\],\s*\.m-dialog:is\(\[data-position='end'\][^{]*\[data-part='header'\]\s*\{\s*border-block-end-color: var\(--m-border-subtle\)/)
    expect(css).toMatch(/\[data-part='header'\] \{[^}]*padding: var\(--m-dialog-padding\) var\(--m-dialog-padding\) calc\(var\(--m-dialog-padding\) \/ 2\);[^}]*border-block-end: var\(--m-border-width\) solid transparent/)
    wrapper.unmount()
  })

  it('hides the page behind it from screen readers and the pointer while it is open', async () => {
    const outside = document.createElement('aside')
    const alreadyInert = document.createElement('div')
    alreadyInert.setAttribute('inert', '')
    const layerOfKit = document.createElement('div')
    keepReachable(layerOfKit)
    const foreignToast = document.createElement('div')
    foreignToast.dataset.scope = 'toast'
    document.body.append(outside, alreadyInert, layerOfKit, foreignToast, document.createElement('script'))
    const wrapper = mount(App, { attachTo: document.body })
    const page = wrapper.find('#opener').element.parentElement!
    await wrapper.find('#opener').trigger('click')
    await tick()

    expect(page.hasAttribute('inert')).toBe(true)
    expect(outside.hasAttribute('inert')).toBe(true)
    expect(layerOfKit.hasAttribute('inert')).toBe(false)
    expect(foreignToast.hasAttribute('inert')).toBe(true)
    expect(document.querySelector('.m-dialog')!.closest('[inert]')).toBeNull()
    const latePanel = document.createElement('aside')
    document.body.append(latePanel)
    await tick()
    expect(latePanel.hasAttribute('inert')).toBe(true)
    latePanel.remove()
    await tick()
    expect(latePanel.hasAttribute('inert')).toBe(false)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await tick()
    expect(page.hasAttribute('inert')).toBe(false)
    expect(outside.hasAttribute('inert')).toBe(false)
    expect(alreadyInert.hasAttribute('inert')).toBe(true)
    wrapper.unmount()
  })

  it('leaves the page alone when the dialog closes before it is drawn', async () => {
    const page = document.createElement('main')
    document.body.append(page)
    const wrapper = mount(MDialog, { attachTo: document.body, props: { open: false, title: 'Quick' } })
    await tick()
    await wrapper.setProps({ open: true })
    await wrapper.setProps({ open: false })
    await tick()

    expect(page.hasAttribute('inert')).toBe(false)
    wrapper.unmount()
  })

  it('keeps the page inert until the last of two dialogs closes', async () => {
    const page = document.createElement('main')
    document.body.append(page)
    const first = mount(MDialog, { attachTo: document.body, props: { open: true, title: 'First' } })
    const second = mount(MDialog, { attachTo: document.body, props: { open: true, title: 'Second' } })
    await tick()
    expect(page.hasAttribute('inert')).toBe(true)

    await second.setProps({ open: false })
    await tick()
    expect(page.hasAttribute('inert')).toBe(true)

    first.unmount()
    await tick()
    expect(page.hasAttribute('inert')).toBe(false)
    second.unmount()
  })

  it('warns once that the physical sides are deprecated and keeps them working', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const left = mount(MDialog, { attachTo: document.body, props: { open: true, title: 'Left', position: 'left' } })
    const again = mount(MDialog, { attachTo: document.body, props: { open: true, title: 'Again', position: 'left' } })
    const start = mount(MDialog, { attachTo: document.body, props: { open: true, title: 'Start', position: 'start' } })
    await tick()

    expect(document.querySelector('.m-dialog[data-position="left"]')).not.toBeNull()
    expect(warned.mock.calls.filter(([text]) => String(text).includes('Dialog position "left" is deprecated'))).toHaveLength(1)
    expect(warned.mock.calls.some(([text]) => String(text).includes('"start" is deprecated'))).toBe(false)
    warned.mockRestore()
    left.unmount()
    again.unmount()
    start.unmount()
  })

  it('makes the dialog underneath inert while a nested one is open', async () => {
    const first = mount(MDialog, { attachTo: document.body, props: { open: true, title: 'First' } })
    await tick()
    const under = document.querySelector('.m-dialog')!
    const second = mount(MDialog, { attachTo: document.body, props: { open: true, title: 'Second' } })
    await tick()

    expect(under.closest('[inert]')).not.toBeNull()
    expect(document.querySelectorAll('.m-dialog')[1]!.closest('[inert]')).toBeNull()

    await second.setProps({ open: false })
    await tick()
    expect(under.closest('[inert]')).toBeNull()
    first.unmount()
    second.unmount()
  })

  it('starts on the first action of the footer when the body has no field, not on the cross', async () => {
    const wrapper = mount(MDialog, {
      attachTo: document.body,
      props: { open: true, title: 'Cancel the visit?' },
      slots: { default: '<p>The patient gets an SMS.</p>', footer: '<button id="keep">Keep</button><button>Cancel visit</button>' },
    })
    await tick()

    expect(document.activeElement?.id).toBe('keep')
    wrapper.unmount()
  })

  it('stays open on Escape when not dismissible', async () => {
    const wrapper = mount(MDialog, { attachTo: document.body, props: { open: true, dismissible: false, title: 'Unsaved form' } })
    await tick()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await tick()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    wrapper.unmount()
  })
})

describe('dialogs over dialogs', () => {
  it('puts the dialog opened last on top, even when it was mounted first', async () => {
    const confirm = ref(false)
    const editor = ref(false)
    const wrapper = mount(defineComponent({
      components: { MDialog },
      setup: () => ({ confirm, editor }),
      template: '<MDialog v-model:open="confirm" title="Save anyway?" /><MDialog v-model:open="editor" title="New absence" />',
    }), { attachTo: document.body })
    const order = (title: string) => Number([...document.querySelectorAll<HTMLElement>('.m-dialog')].find(d => d.textContent?.includes(title))?.style.getPropertyValue('--_order'))

    editor.value = true
    await nextTick()
    confirm.value = true
    await nextTick()
    expect(order('Save anyway?')).toBeGreaterThan(order('New absence'))

    confirm.value = false
    editor.value = false
    await nextTick()
    editor.value = true
    await nextTick()
    expect(order('New absence')).toBe(1)
    wrapper.unmount()
  })

  it('forgets a dialog that goes away open', async () => {
    const open = ref(true)
    const first = mount(defineComponent({ components: { MDialog }, setup: () => ({ open }), template: '<MDialog v-model:open="open" title="Gone" />' }), { attachTo: document.body })
    await nextTick()
    first.unmount()
    const next = mount(defineComponent({ components: { MDialog }, setup: () => ({ open: ref(true) }), template: '<MDialog v-model:open="open" title="Next" />' }), { attachTo: document.body })
    await nextTick()
    expect(Number(document.querySelector<HTMLElement>('.m-dialog')?.style.getPropertyValue('--_order'))).toBe(1)
    next.unmount()
  })
})

describe('Menu', () => {
  it('opens on ArrowDown at the first item, moves past disabled ones and runs the chosen item', async () => {
    const archived = vi.fn()
    const wrapper = mount(Menu, {
      attachTo: document.body,
      props: {
        items: [
          { label: 'Edit' },
          { label: 'Merge', disabled: true },
          { label: 'Archive', onSelect: archived, tone: 'negative', separated: true },
        ],
      },
      slots: { trigger: `<template #trigger="{ props }"><button id="more" v-bind="props">More</button></template>` },
    })

    await wrapper.find('#more').trigger('keydown', { key: 'ArrowDown' })
    await tick()
    const items = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    expect(document.activeElement).toBe(items[0])

    items[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()
    expect(document.activeElement).toBe(items[2])
    expect(document.querySelector('[role="separator"]')).not.toBeNull()

    items[2]!.click()
    await tick()
    expect(archived).toHaveBeenCalledOnce()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    wrapper.unmount()
  })
})

describe('placement', () => {
  it('follows a change of the prop while the menu is open', async () => {
    const wrapper = mount(Menu, {
      attachTo: document.body,
      props: { items: [{ label: 'Edit' }], placement: 'bottom-start' },
      slots: { trigger: `<template #trigger="{ props }"><button id="more" v-bind="props" style="width: 40px">More</button></template>` },
    })
    const root = wrapper.element as HTMLElement
    root.getBoundingClientRect = () => ({ top: 100, bottom: 120, left: 300, right: 340, width: 40, height: 20, x: 300, y: 100, toJSON: () => ({}) })

    await wrapper.find('#more').trigger('click')
    await tick()
    const popup = document.querySelector<HTMLElement>('[role="menu"]')!
    Object.defineProperty(popup, 'offsetWidth', { configurable: true, value: 160 })
    Object.defineProperty(popup, 'offsetHeight', { configurable: true, value: 40 })
    await new Promise(resolve => requestAnimationFrame(resolve))
    expect(popup.style.top).toBe('124px')
    expect(popup.style.left).toBe('300px')

    await wrapper.setProps({ placement: 'top-end' })
    await new Promise(resolve => requestAnimationFrame(resolve))
    expect(popup.style.top).toBe('56px')
    expect(popup.style.left).toBe('180px')
    wrapper.unmount()
  })
})

describe('Alert', () => {
  it('marks a positive alert with a check, not with the sign of information', () => {
    const icon = (tone: 'positive' | 'info') => mount(Alert, { props: { tone, title: 'Saved' } }).find('[data-part="icon"] path').attributes('d')

    expect(icon('positive')).not.toBe(icon('info'))
  })
})

describe('Tabs', () => {
  it('moves with arrows, wraps around and skips disabled tabs', async () => {
    const wrapper: VueWrapper = mount(Tabs, {
      attachTo: document.body,
      props: {
        'modelValue': 'today',
        'items': [{ value: 'today', label: 'Today', count: 4 }, { value: 'week', label: 'Week', disabled: true }, { value: 'all', label: 'All' }],
        'onUpdate:modelValue': (v: string | number) => wrapper.setProps({ modelValue: v }),
      },
      slots: { default: '<template #default="{ value }">Panel {{ value }}</template>' },
    })

    await wrapper.find('[role="tablist"]').trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['all'])
    await wrapper.find('[role="tablist"]').trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['today'])
    expect(wrapper.find('[role="tabpanel"]').text()).toBe('Panel today')
    expect(wrapper.find('[data-part="count"]').text()).toBe('4')
    wrapper.unmount()
  })
})

describe('toasts', () => {
  it('shows toasts, hides them after their time and keeps an error until it is closed', async () => {
    vi.useFakeTimers()
    const toast = useToast()
    const wrapper = mount(ToastViewport, { attachTo: document.body })

    toast.success('Patient saved')
    toast.error('The call was not transferred', { description: 'Dr. Petrosyan went offline' })
    await nextTick()
    expect(document.querySelectorAll('[data-part="toast"]')).toHaveLength(2)
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('went offline')
    expect(document.querySelector<HTMLElement>('[data-scope="toast"][data-part="root"]')?.dataset.placement).toBe('top-center')

    vi.advanceTimersByTime(1999)
    await nextTick()
    expect(toast.toasts).toHaveLength(2)

    vi.advanceTimersByTime(1)
    await nextTick()
    expect(toast.toasts.map(t => t.tone)).toEqual(['negative'])

    toast.clear()
    vi.useRealTimers()
    wrapper.unmount()
  })
})

describe('a crowded toast viewport', () => {
  it('draws only the newest toasts up to its limit and a count on a repeated one', async () => {
    const toast = useToast()
    toast.clear()
    const wrapper = mount(ToastViewport, { attachTo: document.body, props: { limit: 2 } })
    toast.error('First')
    toast.error('Second')
    toast.error('Third')
    toast.error('Third')
    await nextTick()
    const drawn = [...document.querySelectorAll('[data-part="toast"]')]
    expect(drawn.map(li => li.querySelector('[data-part="title"]')?.textContent?.replace(/\s+/g, '').trim())).toEqual(['Second', 'Third×2'])
    const count = drawn[1]!.querySelector<HTMLElement>('[data-scope="toast"][data-part="count"]')!
    expect(count.classList.contains('m-badge')).toBe(true)
    expect(count.dataset.tone).toBe('negative')
    expect(sheet('components/toast.css')).toMatch(/\[data-part='title'\] \{\s*display: flex;\s*align-items: center;\s*gap: var\(--m-space-xs\)/)
    expect(toast.toasts).toHaveLength(3)
    await wrapper.setProps({ limit: 3 })
    expect(document.querySelectorAll('[data-part="toast"]')).toHaveLength(3)
    toast.clear()
    wrapper.unmount()
  })
})

describe('popups inside a layer', () => {
  it('open above the dialog their trigger sits in', async () => {
    const Host = defineComponent(() => () => h('div', { style: 'position: fixed; z-index: 1300' }, [
      h(Select, { options: [{ value: 'a', label: 'A' }], modelValue: null }),
    ]))
    const wrapper = mount(Host, { attachTo: document.body })
    await wrapper.find('button').trigger('click')
    await nextTick()
    await new Promise(resolve => requestAnimationFrame(() => resolve(null)))
    await nextTick()
    const popup = document.querySelector<HTMLElement>('[data-scope="select"][data-part="popup"]')
    expect(popup?.style.zIndex).toBe('1301')
  })
})

describe('Escape inside a dialog', () => {
  it('closes the tooltip first and the dialog with the next press', async () => {
    const wrapper = mount(defineComponent({
      components: { MDialog, Tooltip },
      setup: () => ({ open: ref(true) }),
      template: `<MDialog v-model:open="open" title="Call"><Tooltip text="Mute the call"><button id="mute">Mute</button></Tooltip></MDialog>`,
    }), { attachTo: document.body })
    await tick()
    document.getElementById('mute')!.focus()
    await tick()
    const tip = () => document.querySelector<HTMLElement>('[role="tooltip"]')!
    expect(tip().style.display).not.toBe('none')
    const escape = () => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    escape()
    await tick()
    expect(tip().style.display).toBe('none')
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    escape()
    await tick()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    wrapper.unmount()
  })
})

describe('A hover card inside a dialog', () => {
  it('stays usable: not inert, and the focus may enter its links', async () => {
    const card = ref(false)
    const wrapper = mount(defineComponent({
      components: { MDialog, HoverCard, Tooltip },
      setup: () => ({ open: ref(true), card }),
      template: `
        <MDialog v-model:open="open" title="Visit">
          <HoverCard v-model:open="card"><a id="who" href="#ani">Ani</a><template #content><a id="profile" href="#profile">Profile</a></template></HoverCard>
          <Tooltip text="Mute"><button id="mute">Mute</button></Tooltip>
        </MDialog>`,
    }), { attachTo: document.body, global: { stubs: { transition: false }, provide: { [CONFIG as symbol]: createConfig({ motion: false }) } } })
    await tick()
    card.value = true
    await tick()
    const content = document.querySelector<HTMLElement>('[data-scope="hover-card"][data-part="content"]')!
    expect(content.closest('[inert]')).toBeNull()
    const link = document.getElementById('profile')!
    link.focus()
    link.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    await tick()
    expect(document.activeElement).toBe(link)
    document.getElementById('mute')!.focus()
    await tick()
    const tip = document.querySelector<HTMLElement>('[role="tooltip"]')!
    tip.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    await tick()
    expect(document.activeElement).not.toBe(document.body)
    wrapper.unmount()
  })
})
