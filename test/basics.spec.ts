import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { Accordion, Avatar, Card, Carousel, Field, Grid, Input, Link, Pagination, Progress, Tabs } from '../src/index.ts'
import { watchVisible } from '../src/composables/visible.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('own ids next to the field', () => {
  it('keeps aria-describedby of the app and adds the hint without repeats', async () => {
    const alone = mount(Input, { attrs: { 'aria-describedby': 'custom' } })
    expect(alone.get('input').attributes('aria-describedby')).toBe('custom')
    const wrapper = mount(defineComponent({
      components: { Field, MInput: Input },
      template: '<Field id="name" label="Name" hint="As in the passport"><MInput aria-describedby="custom name-hint" /></Field>',
    }))
    expect(wrapper.get('input').attributes('aria-describedby')).toBe('custom name-hint')
  })
})

describe('tabs without the chosen one', () => {
  const items = [{ value: 1, label: 'One' }, { value: 2, label: 'Two', disabled: true }, { value: 3, label: 'Three' }]

  it('leaves one tab in the Tab order and ties the panel to the chosen tab', async () => {
    const wrapper = mount(Tabs, { props: { items, modelValue: 9 }, slots: { default: 'Panel' } })
    expect(wrapper.findAll('[role="tab"]').map(tab => tab.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
    expect(wrapper.get('[role="tabpanel"]').attributes('aria-labelledby')).toBeUndefined()
    await wrapper.setProps({ modelValue: 2 })
    expect(wrapper.findAll('[role="tab"]').map(tab => tab.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
    await wrapper.setProps({ modelValue: 3 })
    const third = wrapper.findAll('[role="tab"]')[2]!
    expect(third.attributes('tabindex')).toBe('0')
    expect(wrapper.get('[role="tabpanel"]').attributes('aria-labelledby')).toBe(third.attributes('id'))
  })
})

describe('pages of odd sizes', () => {
  it('counts with a whole positive page size and siblings', () => {
    const range = (props: Record<string, number>) => mount(Pagination, { props: { total: 100, ...props } })
    expect(range({ pageSize: 0 }).get('[data-part="range"]').text()).toBe('1-20 of 100')
    expect(range({ pageSize: Number.NaN }).get('[data-part="range"]').text()).toBe('1-20 of 100')
    expect(range({ total: -5 }).get('[data-part="range"]').text()).toBe('0-0 of 0')
    expect(range({ pageSize: 10, siblings: 1.7, page: 5 } as Record<string, number>).findAll('[data-part="page"]').map(page => page.text())).toEqual(['1', '4', '5', '6', '10'])
  })
})

describe('nested accordions', () => {
  it('leaves the arrows of an inner accordion to the inner one', async () => {
    const wrapper = mount(defineComponent({
      components: { Accordion },
      setup: () => ({ outer: [{ value: 'a', title: 'A' }, { value: 'b', title: 'B' }], inner: [{ value: 'x', title: 'X' }, { value: 'y', title: 'Y' }] }),
      template: '<Accordion :items="outer" :model-value="\'a\'"><template #item><Accordion :items="inner" /></template></Accordion>',
    }), { attachTo: document.body })
    const triggers = wrapper.findAll<HTMLButtonElement>('[data-part="trigger"]')
    const inner = triggers.find(trigger => trigger.text() === 'X')!
    inner.element.focus()
    await inner.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement?.textContent).toContain('Y')
    wrapper.unmount()
  })
})

describe('grid columns from defaults', () => {
  it('takes the upper column count from Defaults with min as well', () => {
    const wrapper = mount(Grid, { props: { min: '12rem' }, global: { provide: {} } })
    expect(wrapper.attributes('style')).toContain('minmax(min(12rem, 100%), 1fr)')
    const capped = mount(Grid, { props: { min: '12rem', columns: 3 } })
    expect(capped.attributes('style')).toContain('/ 3)')
  })
})

describe('progress of odd numbers', () => {
  it('never says a negative maximum or a width of NaN', () => {
    const bad = mount(Progress, { props: { value: 5, max: -1 } })
    expect(bad.get('[role="progressbar"]').attributes('aria-valuemax')).toBe('0')
    expect(bad.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('0')
    expect(bad.get('[data-part="bar"]').attributes('style')).toBe('width: 0%;')
    const unknown = mount(Progress, { props: { value: Number.NaN } })
    expect(unknown.get('[role="progressbar"]').attributes('aria-valuenow')).toBeUndefined()
    expect(unknown.get('[data-part="bar"]').attributes('style')).toBeUndefined()
  })
})

describe('carousel position', () => {
  class Watcher {
    static last: Watcher
    seen = new Set<Element>()
    constructor(public callback: (entries: Partial<IntersectionObserverEntry>[]) => void) {
      Watcher.last = this
    }

    observe(element: Element) {
      this.seen.add(element)
    }

    unobserve(element: Element) {
      this.seen.delete(element)
    }

    disconnect() {
      this.seen.clear()
    }
  }

  it('shows the first index on mount, follows fewer slides and reads its roles from the dictionary', async () => {
    vi.stubGlobal('IntersectionObserver', Watcher)
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const scrolls: unknown[] = []
    const scrollTo = vi.spyOn(HTMLElement.prototype, 'scrollTo').mockImplementation(options => scrolls.push(options))
    const wrapper = mount(Carousel, {
      attachTo: document.body,
      props: { 'items': ['A', 'B', 'C', 'D', 'E'], 'label': 'Rooms', 'index': 3, 'onUpdate:index': (value: number) => wrapper.setProps({ index: value }) },
      slots: { default: '<template #default="{ item }">{{ item }}</template>' },
    })
    await nextTick()
    await nextTick()
    expect(scrolls).toEqual([{ left: 0, behavior: 'auto' }])
    expect(wrapper.attributes('aria-roledescription')).toBe('carousel')
    expect(wrapper.find('[data-part="slide"]').attributes('aria-roledescription')).toBe('slide')
    await wrapper.setProps({ items: ['A', 'B'] })
    await nextTick()
    expect(wrapper.props('index')).toBe(1)
    expect(Watcher.last.seen.size).toBe(2)
    await wrapper.setProps({ items: ['A', 'B', 'C', 'D'] })
    expect(wrapper.props('index')).toBe(1)
    const viewport = wrapper.get('[data-part="viewport"]').element
    viewport.dispatchEvent(new Event('pointerdown'))
    viewport.dispatchEvent(new Event('scrollend'))
    scrollTo.mockRestore()
    wrapper.unmount()
  })

  it('measures from the right edge in a right to left page', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const scrolls: unknown[] = []
    const scrollTo = vi.spyOn(HTMLElement.prototype, 'scrollTo').mockImplementation(options => scrolls.push(options))
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const at = Number(this.dataset.index ?? -1)
      return { left: 0, right: at < 0 ? 300 : 300 - at * 100, top: 0, bottom: 0, width: 100, height: 0, x: 0, y: 0, toJSON: () => ({}) }
    })
    const wrapper = mount(Carousel, { attachTo: document.body, attrs: { dir: 'rtl', style: 'direction: rtl' }, props: { items: ['A', 'B', 'C'], label: 'Rooms' }, slots: { default: '<template #default="{ item }">{{ item }}</template>' } })
    wrapper.get('[data-part="viewport"]').element.setAttribute('style', 'direction: rtl')
    await wrapper.findAll('[data-part="nav"]')[1]!.trigger('click')
    expect(scrolls).toEqual([{ left: -100, behavior: 'auto' }])
    rect.mockRestore()
    scrollTo.mockRestore()
    wrapper.unmount()
  })

  it('keeps the buttons off when everything fits in one view, also with loop', () => {
    const wrapper = mount(Carousel, { props: { items: ['A', 'B'], label: 'All', perView: 2, loop: true }, slots: { default: '<template #default="{ item }">{{ item }}</template>' } })
    expect(wrapper.findAll('[data-part="nav"]').map(nav => nav.attributes('disabled'))).toEqual(['', ''])
  })

  it('reads the visible slides in the order of the page, new ones included', async () => {
    vi.stubGlobal('IntersectionObserver', Watcher)
    const root = document.createElement('div')
    root.innerHTML = '<p class="s">0</p><p class="s">1</p>'
    document.body.append(root)
    const seen: string[][] = []
    const stop = watchVisible(root, '.s', elements => seen.push(elements.map(element => element.textContent as string)))
    const added = document.createElement('p')
    added.className = 's'
    added.textContent = '2'
    root.append(added)
    await nextTick()
    expect(Watcher.last.seen.has(added)).toBe(true)
    Watcher.last.callback([{ target: added, isIntersecting: true, intersectionRatio: 1 }, { target: root.firstElementChild as Element, isIntersecting: true, intersectionRatio: 1 }])
    Watcher.last.callback([{ target: added, isIntersecting: false, intersectionRatio: 0 }, { target: root.firstElementChild as Element, isIntersecting: false, intersectionRatio: 0 }])
    expect(seen).toEqual([['0', '2']])
    stop()
  })
})

describe('initials, links and cards', () => {
  it('takes the first grapheme of each part of a name', () => {
    const letters = (name: string) => mount(Avatar, { props: { name } }).get('[data-part="initials"]').text()
    expect(letters('e\u0301mile zola')).toBe('E\u0301Z')
    expect(letters('Анна-Мария')).toBe('АМ')
    expect(letters('👩‍💻 dev')).toBe('👩‍💻D')
    expect(letters('  ')).toBe('')
  })

  it('shows a route object without a router as text and says why once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const lost = mount(Link, { props: { to: { name: 'home' } }, slots: { default: 'Home' } })
    expect(lost.element.tagName).toBe('SPAN')
    expect(lost.attributes('aria-disabled')).toBe('true')
    expect(warn.mock.calls.flat().join(' ')).toContain('vue-router')
    const mail = mount(Link, { props: { href: 'mailto:ani@momo.am' }, slots: { default: 'Mail' } })
    expect(mail.attributes('href')).toBe('mailto:ani@momo.am')
    warn.mockRestore()
  })

  it('puts the link of a card on its title and keeps the actions apart', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const card = mount(Card, { props: { title: 'Room 12', href: '/rooms/12' }, slots: { actions: '<button>Save</button>' } })
    expect(card.attributes('data-linked')).toBeDefined()
    expect(card.attributes('data-interactive')).toBeDefined()
    expect(card.get('h3 a').attributes('href')).toBe('/rooms/12')
    expect(card.get('button').element.closest('a')).toBeNull()
    mount(Card, { props: { title: 'Plain', interactive: true } })
    mount(Card, { props: { title: 'Button', interactive: true, as: 'button' } })
    expect(warn.mock.calls.flat().filter(text => String(text).includes('interactive MCard'))).toHaveLength(1)
    warn.mockRestore()
  })
})
