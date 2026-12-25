import { config as vtu, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import MomoUI, { Accordion, Calendar, CommandPalette, Menu, Select, Textarea, ToastViewport, Tree, useConfirm, useLocale, useToast, CONFIG, useConfig } from '../src/index.ts'

vtu.global.provide = { [CONFIG as symbol]: useConfig() }

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const key = (target: Element, name: string, extra: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...extra }))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('calendar years and months', () => {
  it('walks the cells with the arrows, Home and End and keeps one tab stop', async () => {
    const wrapper = mount(Calendar, { props: { modelValue: '2026-05-10', startView: 'days' }, attachTo: document.body })
    await wrapper.find('[data-part="title"] button').trigger('click')
    const cells = () => wrapper.find('[data-part="cells"]')
    expect(cells().attributes('role')).toBe('group')
    const focused = () => wrapper.find('[data-part="cell"][tabindex="0"]')
    expect(focused().text()).toBe(new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, 4, 1))))
    expect(focused().attributes('aria-current')).toBe('true')

    key(cells().element, 'ArrowDown')
    await tick()
    expect(document.activeElement).toBe(focused().element)
    expect(wrapper.findAll('[data-part="cell"]').findIndex(cell => cell.attributes('tabindex') === '0')).toBe(7)
    key(cells().element, 'ArrowRight')
    await tick()
    expect(wrapper.findAll('[data-part="cell"]').findIndex(cell => cell.attributes('tabindex') === '0')).toBe(8)
    key(cells().element, 'Home')
    await tick()
    expect(wrapper.findAll('[data-part="cell"]').findIndex(cell => cell.attributes('tabindex') === '0')).toBe(0)
    key(cells().element, 'End')
    await tick()
    expect(wrapper.findAll('[data-part="cell"]').findIndex(cell => cell.attributes('tabindex') === '0')).toBe(11)
    key(cells().element, 'x')

    await wrapper.find('[data-part="title"] button').trigger('click')
    const years = () => wrapper.findAll('[data-part="cell"]')
    expect(years().find(cell => cell.attributes('tabindex') === '0')!.text()).toBe('2026')
    key(cells().element, 'ArrowUp')
    await tick()
    expect(years().find(cell => cell.attributes('tabindex') === '0')!.text()).toBe('2023')
    key(cells().element, 'End')
    await tick()
    expect(years().find(cell => cell.attributes('tabindex') === '0')!.text()).toBe(String(years().at(-1)!.text()))
    key(cells().element, 'Home')
    await tick()
    expect(years().find(cell => cell.attributes('tabindex') === '0')!.text()).toBe(years()[0]!.text())
    wrapper.unmount()
  })
})

describe('tree keys', () => {
  const nodes = [
    { id: 'a', label: 'Cardiology', children: [{ id: 'a1', label: 'Echo' }] },
    { id: 'b', label: 'Dentistry', children: [{ id: 'b1', label: 'Implants' }] },
    { id: 'c', label: 'Cosmetology' },
  ]

  it('opens every sibling with * and jumps by the first letter', async () => {
    const wrapper = mount(Tree, { props: { 'nodes': nodes, 'expanded': [], 'onUpdate:expanded': (value: string[]) => wrapper.setProps({ expanded: value }) }, attachTo: document.body })
    const item = (id: string) => wrapper.find(`[data-node-id="${id}"]`)
    await item('a').trigger('keydown', { key: '*' })
    expect(wrapper.props('expanded')).toEqual(['a', 'b'])
    await item('a').trigger('keydown', { key: 'c' })
    await tick()
    expect(document.activeElement).toBe(item('c').element)
    await item('c').trigger('keydown', { key: 'C' })
    await tick()
    expect(document.activeElement).toBe(item('a').element)
    await item('a').trigger('keydown', { key: 'z' })
    await item('a').trigger('keydown', { key: 'c', ctrlKey: true })
    wrapper.unmount()
  })
})

describe('menu sections', () => {
  it('puts the items between separators into groups', async () => {
    const wrapper = mount(Menu, {
      props: { items: [{ label: 'Start', checked: true }, { label: 'End', checked: false }, { label: 'Always', checked: true, separated: true }] },
      slots: { trigger: ({ props }: { props: Record<string, unknown> }) => h('button', props, 'Layout') },
      attachTo: document.body,
    })
    await wrapper.find('button').trigger('click')
    await tick()
    const groups = document.querySelectorAll('[role="menu"] > [role="group"]')
    expect(groups).toHaveLength(2)
    expect(groups[1]!.querySelectorAll('[role="menuitemradio"]')).toHaveLength(1)
    wrapper.unmount()

    const plain = mount(Menu, {
      props: { items: [{ label: 'Edit' }] },
      slots: { trigger: ({ props }: { props: Record<string, unknown> }) => h('button', props, 'More') },
      attachTo: document.body,
    })
    await plain.find('button').trigger('click')
    await tick()
    expect(document.querySelector('[role="menu"] > [role="none"]')).not.toBeNull()
    plain.unmount()
  })
})

describe('confirm without its dialog', () => {
  it('fails loudly instead of waiting for ever', async () => {
    await expect(useConfirm()({ title: 'Delete?' })).rejects.toThrow(/ConfirmDialog/)
  })
})

describe('a fixed direction', () => {
  it('stays when the language changes', async () => {
    let locale!: ReturnType<typeof useLocale>
    const wrapper = mount(defineComponent({
      setup() {
        locale = useLocale()
        return () => h('div')
      },
    }), { global: { plugins: [[MomoUI, { dir: 'rtl' }]] } })
    await locale.set('ru')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ru')
    wrapper.unmount()
  })
})

describe('select with search', () => {
  it('leaves Home and End to the caret of the search', async () => {
    const wrapper = mount(Select, { props: { options: [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }], searchable: true }, attachTo: document.body })
    await wrapper.find('button').trigger('click')
    await tick()
    const search = document.querySelector<HTMLInputElement>('input[type="search"]')!
    const home = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true })
    search.dispatchEvent(home)
    expect(home.defaultPrevented).toBe(false)
    wrapper.unmount()
  })
})

describe('command palette list', () => {
  it('scrolls the active command into view on every move, Home and End too', async () => {
    const scrolled = vi.fn()
    Element.prototype.scrollIntoView = scrolled
    const commands = Array.from({ length: 4 }, (_, i) => ({ id: String(i), label: `Command ${i}` }))
    const wrapper = mount(CommandPalette, { props: { commands, open: true }, attachTo: document.body })
    await tick()
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Commands')
    const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!
    key(input, 'End')
    await tick()
    expect(scrolled).toHaveBeenCalled()
    wrapper.unmount()
  })
})

describe('textarea that grows', () => {
  it('fits again when its width changes', async () => {
    let resize = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) {
        resize = callback
      }

      observe() {}
      disconnect = disconnect
    })
    const wrapper = mount(Textarea, { props: { modelValue: 'a', autosize: true }, attachTo: document.body })
    await tick()
    const area = wrapper.find('textarea').element
    area.style.height = '1px'
    resize()
    await tick()
    expect(area.style.height).toBe('1px')
    Object.defineProperty(area, 'offsetWidth', { configurable: true, value: 300 })
    resize()
    await tick()
    expect(area.style.height).not.toBe('1px')
    wrapper.unmount()
    expect(disconnect).toHaveBeenCalled()
    mount(Textarea, { props: { modelValue: 'b' } }).unmount()
  })
})

describe('accordion with many sections', () => {
  it('stops making a landmark of every panel past six', () => {
    const items = Array.from({ length: 7 }, (_, i) => ({ value: i, title: `Q${i}`, content: 'A' }))
    const many = mount(Accordion, { props: { items } })
    expect(many.find('[data-part="content"]').attributes('role')).toBeUndefined()
    expect(many.find('[data-part="content"]').attributes('aria-labelledby')).toBeUndefined()
    const few = mount(Accordion, { props: { items: items.slice(0, 3) } })
    expect(few.find('[data-part="content"]').attributes('role')).toBe('region')
  })
})

describe('toast announcements', () => {
  it('announces through one labelled region and interrupts only for errors', async () => {
    const wrapper = mount(ToastViewport, { attachTo: document.body })
    const toast = useToast()
    toast.success('Saved', { duration: 0 })
    toast.error('Not saved', { duration: 0 })
    await nextTick()
    const region = document.querySelector('ol[aria-live="polite"]')!
    expect(region.getAttribute('aria-label')).toBe('Notifications')
    const roles = [...region.querySelectorAll('li')].map(li => li.getAttribute('role'))
    expect(roles).toEqual([null, 'alert'])
    toast.clear()
    wrapper.unmount()
  })
})
