import { flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { Alert, Button as MButton, Dialog as MDialog, Menu, Select, Tabs, ToastViewport, useToast } from '../src/index.ts'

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
  it('shows toasts and hides every tone, errors included, after their time', async () => {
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
    expect(toast.toasts).toHaveLength(0)

    vi.useRealTimers()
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
