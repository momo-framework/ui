import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { AppShell, Combobox, NavList } from '../src/index.ts'

const tick = async () => {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 0))
}

function screen(narrow: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: narrow,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
}

const items = [
  { label: 'Today', href: '/today', active: true, badge: 3 },
  { label: 'Patients', href: '/patients' },
]

function shell(props: Record<string, unknown> = {}) {
  return mount(AppShell, {
    attachTo: document.body,
    props,
    slots: {
      sidebar: () => h(NavList, { items }),
      header: () => h('h1', 'Patients'),
      default: () => h('p', 'page'),
    },
  })
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('AppShell and NavList', () => {
  it('collapses the sidebar to a rail that keeps short labels under the icons', async () => {
    screen(false)
    const wrapper: VueWrapper = shell({ 'collapsed': false, 'onUpdate:collapsed': (v: boolean) => wrapper.setProps({ collapsed: v }) })
    await tick()

    const link = wrapper.find('[data-part="link"]')
    expect(link.attributes('aria-current')).toBe('page')
    expect(link.attributes('aria-label')).toBeUndefined()
    expect(wrapper.find('[data-part="badge"]').text()).toBe('3')

    await wrapper.find('[data-part="collapse"]').trigger('click')
    await tick()
    expect(wrapper.attributes('data-collapsed')).toBe('')
    expect(wrapper.find('[data-scope="nav-list"][data-part="root"]').attributes('data-rail')).toBe('labels')
    expect(wrapper.find('[data-part="link"]').attributes('aria-label')).toBeUndefined()
    expect(wrapper.find('[data-part="label"]').text()).toBe('Today')
    expect(wrapper.find('[data-part="collapse"]').attributes('aria-expanded')).toBe('false')
  })

  it('names the links for screen readers in a rail of icons only', async () => {
    screen(false)
    const wrapper = shell({ collapsed: true, rail: 'icons' })
    await tick()

    expect(wrapper.find('[data-scope="nav-list"][data-part="root"]').attributes('data-rail')).toBe('icons')
    const link = wrapper.find('[data-part="link"]')
    expect(link.attributes('aria-label')).toBeUndefined()
    expect(link.find('[data-part="label"]').text()).toBe('Today')
  })

  it('turns the sidebar into a drawer on a narrow window, closed by Escape and by a link', async () => {
    screen(true)
    const wrapper: VueWrapper = shell({ 'open': false, 'onUpdate:open': (v: boolean) => wrapper.setProps({ open: v }) })
    await tick()

    expect(wrapper.find('[data-part="collapse"]').exists()).toBe(false)
    const sidebar = () => wrapper.find('[data-part="sidebar"]')
    expect(sidebar().attributes('inert')).toBeDefined()

    await wrapper.find('[data-part="toggle"]').trigger('click')
    await tick()
    expect(sidebar().attributes('data-open')).toBe('')
    expect(sidebar().attributes('inert')).toBeUndefined()
    expect(wrapper.find('[data-part="backdrop"]').exists()).toBe(true)

    await wrapper.trigger('keydown', { key: 'Escape' })
    await tick()
    expect(sidebar().attributes('data-open')).toBeUndefined()

    await wrapper.find('[data-part="toggle"]').trigger('click')
    await wrapper.findAll('[data-part="link"]')[1]!.trigger('click')
    await tick()
    expect(sidebar().attributes('data-open')).toBeUndefined()
  })

  it('renders a route through RouterLink and takes its active state', async () => {
    screen(false)
    const RouterLink = defineComponent({
      props: { to: { type: String, required: true }, custom: Boolean },
      setup(props, { slots }) {
        return () => slots.default?.({ href: props.to, navigate: () => {}, isActive: props.to === '/calls', isExactActive: false })
      },
    })
    const wrapper = mount(NavList, {
      props: { items: [{ label: 'Calls', to: '/calls' }, { label: 'Calls today', to: '/calls', exact: true }] },
      global: { components: { RouterLink } },
    })

    const links = wrapper.findAll('a')
    expect(links[0]!.attributes('href')).toBe('/calls')
    expect(links[0]!.attributes('aria-current')).toBe('page')
    expect(links[1]!.attributes('aria-current')).toBeUndefined()
  })
})

describe('Combobox', () => {
  const people = [
    { value: 1, label: 'Ani Petrosyan', description: '091 204 118' },
    { value: 2, label: 'Aram Hakobyan', disabled: true },
    { value: 3, label: 'Arpi Sargsyan' },
  ]

  it('searches after a pause, moves over disabled options and picks with Enter', async () => {
    vi.useFakeTimers()
    const search = vi.fn()
    const select = vi.fn()
    const wrapper: VueWrapper = mount(Combobox, {
      attachTo: document.body,
      props: {
        'options': [],
        'minLength': 2,
        'query': '',
        'modelValue': null,
        'onUpdate:query': (v: string) => wrapper.setProps({ query: v }),
        'onUpdate:modelValue': (v: string | number | null) => wrapper.setProps({ modelValue: v }),
        'onSearch': search,
        'onSelect': select,
      },
    })
    const input = wrapper.find('input')

    await input.setValue('a')
    vi.advanceTimersByTime(300)
    expect(search).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain('Type at least 2 characters')

    await input.setValue('ar')
    vi.advanceTimersByTime(100)
    await input.setValue('arp')
    vi.advanceTimersByTime(250)
    expect(search).toHaveBeenCalledTimes(1)
    expect(search).toHaveBeenCalledWith('arp')

    await wrapper.setProps({ options: people })
    await nextTick()
    expect(input.attributes('aria-expanded')).toBe('true')

    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-activedescendant')).toBe(document.querySelectorAll('[role="option"]')[2]?.id)

    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(select).toHaveBeenCalledWith(people[2])
    expect((wrapper.props() as Record<string, unknown>).modelValue).toBe(3)
    expect((wrapper.props() as Record<string, unknown>).query).toBe('Arpi Sargsyan')
    expect(input.attributes('aria-expanded')).toBe('false')

    vi.advanceTimersByTime(300)
    expect(search).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  const box = (props: Record<string, unknown> = {}) => {
    const wrapper: VueWrapper = mount(Combobox, {
      attachTo: document.body,
      props: {
        'options': people,
        'query': '',
        'modelValue': null,
        'onUpdate:query': (v: string) => wrapper.setProps({ query: v }),
        'onUpdate:modelValue': (v: string | number | null) => wrapper.setProps({ modelValue: v }),
        ...props,
      },
      slots: { leading: '<b>@</b>' },
    })
    return wrapper
  }
  const value = (wrapper: VueWrapper) => (wrapper.props() as Record<string, unknown>).modelValue

  it('never picks an option it does not show while the query is too short', async () => {
    const wrapper = box({ minLength: 3 })
    const input = wrapper.find('input')
    await input.setValue('ar')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'Enter' })
    expect(value(wrapper)).toBeNull()
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0)
    wrapper.unmount()
  })

  it('opens on arrows and focus, picks by pointer, clears on Escape and closes on Tab', async () => {
    const wrapper = box({ keepQuery: false, loading: true })
    const input = wrapper.find('input')
    await input.trigger('focus')
    expect(input.attributes('aria-expanded')).toBe('false')
    await input.setValue('a')
    await input.trigger('keydown', { key: 'Tab' })
    expect(input.attributes('aria-expanded')).toBe('false')
    await input.trigger('focus')
    expect(input.attributes('aria-expanded')).toBe('true')
    await input.trigger('keydown', { key: 'Escape' })
    expect(input.attributes('aria-expanded')).toBe('false')
    expect((wrapper.props() as Record<string, unknown>).query).toBe('a')
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(input.attributes('aria-expanded')).toBe('true')
    expect(input.attributes('aria-activedescendant')).toBe(document.querySelectorAll('[role="option"]')[2]?.id)
    const options = document.querySelectorAll<HTMLElement>('[role="option"]')
    options[1]!.dispatchEvent(new PointerEvent('pointerenter'))
    options[0]!.dispatchEvent(new PointerEvent('pointerenter'))
    await nextTick()
    expect(input.attributes('aria-activedescendant')).toBe(options[0]!.id)
    options[1]!.click()
    expect(value(wrapper)).toBeNull()
    options[0]!.click()
    await nextTick()
    expect(value(wrapper)).toBe(1)
    expect((wrapper.props() as Record<string, unknown>).query).toBe('')
    await input.setValue('x')
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await nextTick()
    await input.trigger('keydown', { key: 'Escape' })
    expect((wrapper.props() as Record<string, unknown>).query).toBe('')
    expect(value(wrapper)).toBeNull()
    await input.trigger('keydown', { key: 'Escape' })
    await input.trigger('keydown', { key: 'Enter' })
    await input.trigger('keydown', { key: 'a' })
    wrapper.unmount()
  })

  it('says it is loading or found nothing and focuses from outside', async () => {
    const wrapper = box({ options: [], loading: true })
    const input = wrapper.find('input')
    await input.setValue('zz')
    expect(document.body.textContent).toContain('Loading')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await wrapper.setProps({ loading: false })
    expect(document.body.textContent).toContain('Nothing found')
    ;(wrapper.vm as unknown as { focus: () => void }).focus()
    expect(document.activeElement).toBe(input.element)
    wrapper.unmount()
  })
})

describe('styles of the app frame', () => {
  it('reach only parts of their own component, not a table header inside the page', async () => {
    const { sheet } = await import('./sheets.ts')
    const css = `${sheet('components/app-shell.css')}\n${sheet('components/nav-list.css')}`
    const loose = css.split('\n').filter(line => /\.m-(app-shell|nav-list)(\[[\w-]+\])* \[data-part=/.test(line))
    expect(loose).toEqual([])
  })
})

describe('Combobox pending search', () => {
  afterEach(() => vi.useRealTimers())

  it('drops the search waiting for its pause when an option is picked or the list closes, and searches again after', async () => {
    vi.useFakeTimers()
    const search = vi.fn()
    const wrapper: VueWrapper = mount(Combobox, {
      attachTo: document.body,
      props: {
        'options': [{ value: 1, label: 'Ani Petrosyan' }],
        'query': '',
        'modelValue': null,
        'debounce': 300,
        'onUpdate:query': (v: string) => wrapper.setProps({ query: v }),
        'onUpdate:modelValue': (v: string | number | null) => wrapper.setProps({ modelValue: v }),
        'onSearch': search,
      },
    })
    const input = wrapper.find('input')
    await input.setValue('an')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'Enter' })
    vi.advanceTimersByTime(1000)
    expect(wrapper.emitted('update:modelValue')).toEqual([[1]])
    expect(search).not.toHaveBeenCalled()

    await input.setValue('ar')
    await input.trigger('keydown', { key: 'Tab' })
    vi.advanceTimersByTime(1000)
    expect(search).not.toHaveBeenCalled()

    await input.setValue('ara')
    vi.advanceTimersByTime(300)
    expect(search).toHaveBeenCalledExactlyOnceWith('ara')
    wrapper.unmount()
  })
})

describe('Combobox with nothing to pick', () => {
  it('keeps no active option when every option is disabled', async () => {
    const wrapper = mount(Combobox, { attachTo: document.body, props: { 'options': [{ value: 1, label: 'Ani', disabled: true }], 'query': '', 'onUpdate:query': (v: string): unknown => wrapper.setProps({ query: v }) } })
    const input = wrapper.find('input')
    await input.setValue('a')
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-activedescendant')).toBeUndefined()
    wrapper.unmount()
  })
})
