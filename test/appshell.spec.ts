import { flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import type { ShellContext } from '../src/index.ts'
import { AppShell, MomoUI, useShell } from '../src/index.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

function screen(narrow: boolean) {
  window.matchMedia = ((query: string) => ({ matches: narrow && query.includes('max-width'), media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia
}

const items = [{ label: 'Today', href: '/' }, { title: 'Work', items: [{ label: 'Calls', href: '/calls' }] }]

let context: ShellContext | null = null
const Probe = defineComponent({
  setup: () => {
    context = useShell()
    return () => h('span')
  },
})

const shell = (props: Record<string, unknown> = {}) => {
  const wrapper: VueWrapper = mount(AppShell, {
    attachTo: document.body,
    props: { items, ...props },
    slots: { actions: () => h(Probe), default: () => h('p', 'page') },
    global: { plugins: [[MomoUI, { preset: false }]] as never },
  })
  return wrapper
}

const key = (wrapper: VueWrapper, name: string) => wrapper.trigger('keydown', { key: name })

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  localStorage.clear()
  screen(false)
})

describe('AppShell from the inside', () => {
  it('plays the aside in and out when its slot comes and goes', async () => {
    const shown = ref(false)
    const Host = defineComponent({
      components: { AppShell },
      setup: () => ({ shown, items }),
      template: '<AppShell :items="items"><template v-if="shown" #aside><p>details</p></template><p>page</p></AppShell>',
    })
    const wrapper = mount(Host, { attachTo: document.body, global: { stubs: { transition: false }, plugins: [[MomoUI, { preset: false }]] as never } })
    expect(wrapper.find('[data-part="aside"]').exists()).toBe(false)
    shown.value = true
    await tick()
    expect(wrapper.find('[data-part="aside"]').text()).toBe('details')
    shown.value = false
    await vi.waitFor(() => expect(wrapper.find('[data-part="aside"]').exists()).toBe(false))
    wrapper.unmount()
  })

  it('opens and closes the drawer through the shell context', async () => {
    screen(true)
    const wrapper = shell()
    await tick()
    context!.open()
    await tick()
    expect(wrapper.find('[data-part="sidebar"]').attributes('data-open')).toBe('')
    context!.hide()
    await tick()
    expect(wrapper.find('[data-part="sidebar"]').attributes('data-open')).toBeUndefined()
    wrapper.unmount()
  })

  it('keeps an always visible sidebar when asked to hide and changes only what differs', async () => {
    const wrapper = shell()
    await tick()
    context!.hide()
    await tick()
    expect(wrapper.attributes('data-hidden')).toBeUndefined()
    context!.set({ navigation: 'start', reveal: 'always' })
    context!.set({ collapsed: true })
    await tick()
    expect(wrapper.emitted('update:navigation')).toBeUndefined()
    expect(wrapper.emitted('update:collapsed')).toEqual([[true]])
    await wrapper.find('[data-part="sidebar"]').trigger('pointerleave')
    await key(wrapper, 'Enter')
    wrapper.unmount()
  })

  it('takes new props over a choice made inside', async () => {
    const wrapper = shell()
    await tick()
    context!.set({ navigation: 'top', reveal: 'hover' })
    await tick()
    expect(wrapper.attributes('data-navigation')).toBe('top')
    await wrapper.setProps({ navigation: 'end', reveal: 'scroll' })
    expect(wrapper.attributes('data-navigation')).toBe('end')
    expect(wrapper.attributes('data-reveal')).toBe('scroll')
    wrapper.unmount()
  })
})

describe('AppShell on hover', () => {
  it('shows the top bar under the pointer and hides it after it leaves', async () => {
    vi.useFakeTimers()
    const wrapper = shell({ navigation: 'top', reveal: 'hover' })
    await vi.runOnlyPendingTimersAsync()
    const header = wrapper.find('[data-part="header"]')
    context!.open()
    await vi.runOnlyPendingTimersAsync()
    expect(header.attributes('data-hidden')).toBeUndefined()
    await header.trigger('pointerleave')
    vi.advanceTimersByTime(300)
    await vi.runOnlyPendingTimersAsync()
    expect(wrapper.find('[data-part="header"]').attributes('data-hidden')).toBe('')
    await header.trigger('pointerenter')
    wrapper.unmount()
  })

  it('hides an open hover sidebar on Escape and shows a hover bar on focus', async () => {
    const wrapper = shell({ reveal: 'hover' })
    await tick()
    await wrapper.find('[data-part="sidebar"]').trigger('focusin')
    await wrapper.find('[data-part="sidebar"]').trigger('pointerenter')
    expect(wrapper.attributes('data-hidden')).toBeUndefined()
    await key(wrapper, 'Escape')
    expect(wrapper.attributes('data-hidden')).toBe('')
    await key(wrapper, 'Escape')
    wrapper.unmount()

    const bar = shell({ navigation: 'bottom', reveal: 'hover' })
    await tick()
    await bar.find('[data-part="bar"]').trigger('focusin')
    expect(bar.find('[data-part="bar"]').attributes('data-hidden')).toBeUndefined()
    bar.unmount()

    const still = shell({ navigation: 'bottom' })
    await tick()
    await still.find('[data-part="bar"]').trigger('focusin')
    await bar.find('[data-part="bar"]').trigger('pointerenter')
    await bar.find('[data-part="bar"]').trigger('pointerleave')
    await still.find('[data-part="header"]').trigger('pointerenter')
    await still.find('[data-part="header"]').trigger('pointerleave')
    still.unmount()
  })
})

describe('AppShell scroll and storage', () => {
  it('ignores a tiny scroll', async () => {
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      fn()
      return 1
    })
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
    const wrapper = shell({ navigation: 'bottom', reveal: 'scroll' })
    await tick()
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 3 })
    window.dispatchEvent(new Event('scroll'))
    await tick()
    expect(wrapper.find('[data-part="bar"]').attributes('data-hidden')).toBeUndefined()
    vi.unstubAllGlobals()
    wrapper.unmount()
  })

  it('lives with broken or blocked storage', async () => {
    localStorage.setItem('shell', '{broken')
    const broken = shell({ persist: 'shell' })
    await tick()
    expect(broken.attributes('data-navigation')).toBe('start')
    broken.unmount()

    const blockedWrite = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const blocked = shell({ persist: 'shell' })
    await tick()
    context!.set({ collapsed: true })
    await tick()
    expect(blocked.attributes('data-collapsed')).toBe('')
    blocked.unmount()
    blockedWrite.mockRestore()
  })

  it('reads only known values back', async () => {
    localStorage.setItem('shell', JSON.stringify({ navigation: 'sideways', reveal: 'never', collapsed: 'yes' }))
    const wrapper = shell({ persist: 'shell' })
    await tick()
    expect(wrapper.attributes('data-navigation')).toBe('start')
    expect(wrapper.attributes('data-reveal')).toBe('always')
    wrapper.unmount()
  })
})

describe('AppShell closing', () => {
  it('closes from the backdrop, from a link on hover and forgets a stale open on a wide screen', async () => {
    screen(true)
    const drawer = shell({ 'open': true, 'onUpdate:open': (v: boolean) => drawer.setProps({ open: v }) })
    await tick()
    await drawer.find('[data-part="backdrop"]').trigger('click')
    expect((drawer.props() as Record<string, unknown>).open).toBe(false)
    drawer.unmount()

    screen(false)
    const hover = shell({ reveal: 'hover' })
    await tick()
    context!.open()
    await tick()
    context!.close()
    await tick()
    expect(hover.attributes('data-hidden')).toBe('')
    hover.unmount()

    const forget = vi.fn()
    const stale = shell({ 'open': true, 'onUpdate:open': forget })
    await tick()
    expect(forget).toHaveBeenCalledWith(false)
    stale.unmount()
  })
})

describe('AppShell on a resized window', () => {
  it('closes an open drawer when the window grows wide', async () => {
    let narrow = true
    const listeners: (() => void)[] = []
    window.matchMedia = ((query: string) => ({ get matches() {
      return narrow
    }, media: query, addEventListener: (_: string, fn: () => void) => listeners.push(fn), removeEventListener: () => {} })) as unknown as typeof window.matchMedia
    const wrapper = shell()
    await tick()
    await wrapper.find('[data-part="toggle"]').trigger('click')
    await tick()
    expect(wrapper.find('[data-part="sidebar"]').attributes('data-open')).toBe('')
    narrow = false
    listeners.forEach(fn => fn())
    await tick()
    expect(wrapper.find('[data-part="sidebar"]').attributes('data-open')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('AppShell with branches', () => {
  it('opens a branch of a collapsed rail as a popover beside it and folds it on Escape', async () => {
    const branched = [{ title: 'Work', items: [{ label: 'Management', icon: defineComponent({ render: () => h('svg') }), children: [
      { label: 'Reports', children: [{ label: 'Calls', href: '/reports/calls', active: true }] },
      { label: 'Queues', href: '/queues' },
    ] }] }]
    const wrapper = mount(AppShell, {
      attachTo: document.body,
      props: { items: branched, rail: 'icons' },
      slots: { actions: () => h(Probe), default: () => h('p', 'page') },
      global: { plugins: [[MomoUI, { preset: false }]] as never, config: { globalProperties: { $router: { push: vi.fn(), currentRoute: { value: { path: '/' } } } } } },
    })
    await tick()
    context!.set({ collapsed: true })
    await tick()

    const trigger = wrapper.find('[data-part="item"][data-branch] button')
    expect(trigger.attributes('aria-label')).toBe('Management')
    expect(trigger.attributes('data-active')).toBe('')
    await trigger.trigger('click')
    await tick()
    expect(document.querySelector('.m-popover-popup')?.textContent).toContain('Queues')

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await tick()
    expect(document.querySelector('.m-popover-popup [data-part="link"]')).toBeNull()
    wrapper.unmount()
  })
})
