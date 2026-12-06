import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import type { NavItem } from '../src/index.ts'
import { MomoUI, NavList } from '../src/index.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const observed: ResizeObserverCallback[] = []

class FakeObserver {
  constructor(callback: ResizeObserverCallback) {
    observed.push(callback)
  }

  observe() {}
  disconnect() {}
}

const size = (item: number, box: number) => {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(item)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(box)
}

const Icon = defineComponent({ render: () => h('svg') })

const items: NavItem[] = [
  { label: 'Today', href: '/', icon: Icon, badge: 0 },
  { label: 'Clients', to: '/clients' },
  { label: 'Calls', to: { name: 'calls' } },
  { label: 'Archive', href: '/archive', active: true },
  { label: 'Locked', disabled: true },
  { label: 'Plain' },
]

const nav = (props: Record<string, unknown>, global: Record<string, unknown> = {}) => mount(NavList, {
  attachTo: document.body,
  props: { items, ...props },
  global: { plugins: [[MomoUI, { preset: false }]] as never, ...global },
})

const panel = () => [...document.querySelectorAll<HTMLElement>('.m-popover-popup [data-part="link"]')]

beforeEach(() => {
  observed.length = 0
  vi.stubGlobal('ResizeObserver', FakeObserver)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('NavList in a row', () => {
  it('moves what does not fit into a panel of the same links and follows them', async () => {
    size(100, 330)
    const push = vi.fn()
    const wrapper = nav({ orientation: 'horizontal' }, { config: { globalProperties: { $router: { push } } } })
    await tick()
    const shown = () => wrapper.findAll('[data-part="item"]').filter(item => (item.element as HTMLElement).style.display !== 'none').length
    expect(shown()).toBe(3)
    expect(wrapper.find('[data-part="more"]').attributes('data-active')).toBe('')

    const open = async () => {
      await wrapper.find('[data-part="more"]').trigger('click')
      await tick()
    }
    await open()
    expect(panel().map(link => link.textContent?.trim())).toEqual(['Calls', 'Archive', 'Locked', 'Plain'])
    expect(document.querySelector('.m-popover-popup [aria-current="page"]')?.textContent?.trim()).toBe('Archive')
    panel().find(link => link.textContent?.trim() === 'Plain')!.click()
    await tick()
    expect(document.querySelector('.m-popover-popup')).toBeNull()
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ label: 'Plain' })

    size(10, 1000)
    observed[0]!([], {} as ResizeObserver)
    await tick()
    expect(shown()).toBe(6)
    wrapper.unmount()
  })

  it('pushes a named route of a hidden link to the router', async () => {
    size(100, 330)
    const push = vi.fn()
    const wrapper = nav({ orientation: 'horizontal', items: [items[3]!, items[3]!, items[3]!, items[2]!].map((item, i) => ({ ...item, label: `${item.label}${i}` })) }, { config: { globalProperties: { $router: { push } } } })
    await tick()
    await wrapper.find('[data-part="more"]').trigger('click')
    await tick()
    panel().at(-1)!.click()
    expect(push).toHaveBeenCalledWith({ name: 'calls' })
    wrapper.unmount()
  })

  it('titles hidden links by their groups and sums their badges on the more button', async () => {
    size(100, 330)
    const list: NavItem[] = [{ label: 'A' }, { label: 'B' }, { label: 'C', badge: 2 }, { label: 'D', badge: 3 }, { label: 'E' }]
    const wrapper = nav({ orientation: 'horizontal', items: list, groups: [{ items: list.slice(0, 3) }, { title: 'Workspace', items: list.slice(3) }] })
    await tick()
    expect(wrapper.find('[data-part="more"] [data-part="badge"]').text()).toBe('5')
    await wrapper.find('[data-part="more"]').trigger('click')
    await tick()
    expect([...document.querySelectorAll('.m-popover-popup [data-part="title"]')].map(title => title.textContent)).toEqual(['Workspace'])
    wrapper.unmount()

    const dotted = nav({ orientation: 'bar', items: [...list.slice(0, 4), { label: 'E', badge: 'new' }, { label: 'F' }] })
    await tick()
    expect(dotted.find('[data-part="more"] [data-part="badge"]').attributes('data-dot')).toBe('')
    dotted.unmount()
  })

  it('keeps everything when there is nothing to measure or no observer', async () => {
    const empty = nav({ orientation: 'horizontal', items: [] })
    await tick()
    observed[0]!([], {} as ResizeObserver)
    expect(empty.find('[data-part="more"]').exists()).toBe(false)
    empty.unmount()

    const gone = nav({ orientation: 'horizontal' })
    gone.unmount()
    await tick()

    vi.stubGlobal('ResizeObserver', undefined)
    const plain = nav({ orientation: 'horizontal' })
    await tick()
    expect(plain.find('[data-part="more"]').exists()).toBe(false)
    plain.unmount()
  })

  it('keeps four in a bottom bar and labels the more button', async () => {
    const wrapper = nav({ orientation: 'bar' })
    await tick()
    expect(wrapper.find('[data-part="more"]').attributes('aria-label')).toBeUndefined()
    expect(wrapper.find('[data-part="more"] [data-part="label"]').text()).toBe('More')
    wrapper.unmount()
  })
})

describe('NavList links', () => {
  const RouterLink = defineComponent({
    props: { to: { type: [String, Object], required: true }, custom: Boolean },
    setup: (props, { slots }) => () => slots.default?.({ href: typeof props.to === 'string' ? props.to : '/named', navigate: vi.fn(), isActive: props.to === '/clients', isExactActive: false }),
  })

  it('goes through RouterLink and blocks disabled links', async () => {
    const select = vi.fn()
    const wrapper = nav({ items: [{ label: 'Clients', to: '/clients', exact: true, onSelect: select }, { label: 'Calls', to: '/calls', disabled: true, icon: Icon, badge: 2 }] }, { components: { RouterLink } })
    const links = wrapper.findAll('a[data-part="link"]')
    expect(links[0]!.attributes('aria-current')).toBeUndefined()
    expect(links[1]!.attributes('aria-disabled')).toBe('true')
    await links[0]!.trigger('click')
    expect(select).toHaveBeenCalledOnce()
    const event = new MouseEvent('click', { cancelable: true, bubbles: true })
    links[1]!.element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    wrapper.unmount()
  })

  it('draws its own icons from a slot', () => {
    const wrapper = mount(NavList, { props: { items: [{ label: 'Clients', href: '/' }] }, slots: { icon: '<i class="own" />' } })
    expect(wrapper.find('.own').exists()).toBe(true)
  })
})

describe('NavList branches', () => {
  const branches: NavItem[] = [
    { label: 'Patients', href: '/patients' },
    { label: 'Management', icon: Icon, children: [
      { label: 'Settings', href: '/settings', icon: 'lucide:check' },
      { label: 'Queues', href: '/settings/queues', active: true },
    ] },
    { label: 'Reports', badge: 3, children: [{ label: 'Calls', href: '/reports/calls' }] },
  ]

  it('opens the branch holding the active page and folds the others until clicked', async () => {
    const wrapper = nav({ items: branches, orientation: 'vertical' })
    await tick()

    const toggles = wrapper.findAll('button[aria-expanded]')
    expect(toggles.map(toggle => toggle.attributes('aria-expanded'))).toEqual(['true', 'false'])
    expect(wrapper.findAll('[data-depth="1"] [data-part="link"]').map(link => link.text())).toEqual(['Settings', 'Queues'])
    expect(toggles[1]!.find('[data-part="badge"]').text()).toBe('3')
    expect(toggles[0]!.element.lastElementChild?.getAttribute('data-part')).toBe('chevron')
    expect(wrapper.find('[data-depth="1"] [data-part="link"] [data-part="icon"] svg').exists()).toBe(true)

    await toggles[1]!.trigger('click')
    expect(toggles[1]!.attributes('aria-expanded')).toBe('true')
    expect(toggles[1]!.find('[data-part="badge"]').exists()).toBe(false)
    await toggles[0]!.trigger('click')
    expect(wrapper.findAll('[data-depth="1"] [data-part="link"]').map(link => link.text())).toEqual(['Calls'])
    wrapper.unmount()
  })

  it('shows a branch as a popover in a horizontal bar and closes it on a choice', async () => {
    const wrapper = nav({ items: branches, orientation: 'horizontal' })
    await tick()

    const trigger = wrapper.findAll('[data-part="item"][data-branch] > button, [data-part="item"][data-branch] button')[0]!
    expect(trigger.attributes('data-active')).toBe('')
    await trigger.trigger('click')
    await tick()
    expect(panel().map(link => link.textContent?.trim())).toEqual(['Settings', 'Queues'])

    panel()[0]!.click()
    await tick()
    expect(wrapper.emitted('select')?.at(-1)?.[0]).toMatchObject({ label: 'Settings' })
    wrapper.unmount()
  })

  it('follows the route of the router, keeps a disabled branch shut and passes a nested choice up', async () => {
    const wrapper = nav({
      orientation: 'vertical',
      items: [
        { label: 'Calls', children: [{ label: 'Lines', to: '/lines' }, { label: 'Sources', to: '/sources' }] },
        { label: 'Locked', disabled: true, children: [{ label: 'Hidden', to: '/hidden' }] },
      ],
    }, { config: { globalProperties: { $router: { push: vi.fn(), currentRoute: { value: { path: '/sources/7' } } } } } })
    await tick()

    const [calls, locked] = wrapper.findAll('button[aria-expanded]')
    expect(calls!.attributes('aria-expanded')).toBe('true')
    await locked!.trigger('click')
    expect(locked!.attributes('aria-expanded')).toBe('false')
    await wrapper.find('[data-depth="1"] a').trigger('click')
    expect(wrapper.emitted('select')?.at(-1)?.[0]).toMatchObject({ label: 'Lines' })
    await calls!.trigger('click')
    expect(calls!.attributes('aria-expanded')).toBe('false')
    expect(calls!.attributes('data-active')).toBe('')
    wrapper.unmount()
  })
})
