import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { ContextMenu, Heading, Link, Text, Toolbar } from '../src/index.ts'

describe('ContextMenu', () => {
  it('opens at the pointer, runs an item and gives the focus back', async () => {
    const onSelect = vi.fn()
    const wrapper = mount(ContextMenu, { props: { items: [{ label: 'Copy', onSelect }] }, slots: { default: '<button id="row">Row</button>' }, attachTo: document.body })
    const row = wrapper.find('#row').element as HTMLButtonElement
    row.focus()
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 80 })
    row.dispatchEvent(event)
    await nextTick()
    await nextTick()

    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.find('[data-scope="menu"][data-part="root"]').attributes('style')).toContain('top: 80px')
    const item = document.querySelector<HTMLElement>('[role="menuitem"]')!
    expect(document.activeElement).toBe(item)
    item.click()
    await nextTick()
    await nextTick()
    expect(onSelect).toHaveBeenCalled()
    expect(document.activeElement).toBe(row)
    wrapper.unmount()
  })

  it('opens under the element on the keyboard, lets the browser menu through when off', async () => {
    const wrapper = mount(ContextMenu, { props: { items: [{ label: 'Copy' }] }, slots: { default: '<button id="row">Row</button>' }, attachTo: document.body })
    const row = wrapper.find('#row').element as HTMLButtonElement
    row.getBoundingClientRect = () => ({ left: 10, bottom: 30 }) as DOMRect
    row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(wrapper.find('[data-scope="menu"][data-part="root"]').attributes('style')).toContain('top: 30px')
    ;(wrapper.vm as unknown as { close: () => void }).close()
    await nextTick()

    await wrapper.setProps({ disabled: true })
    const blocked = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    row.dispatchEvent(blocked)
    expect(blocked.defaultPrevented).toBe(false)
    await wrapper.setProps({ disabled: false, items: [] })
    const empty = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    row.dispatchEvent(empty)
    expect(empty.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('opens on a target that is not an element', async () => {
    const wrapper = mount(ContextMenu, { props: { items: [{ label: 'Copy' }] }, attachTo: document.body })
    ;(wrapper.vm as unknown as { openAt: (event: MouseEvent) => void }).openAt(new MouseEvent('contextmenu'))
    await nextTick()
    expect(document.querySelector('[role="menu"]')).not.toBeNull()
    wrapper.unmount()
  })
})

describe('Toolbar', () => {
  const App = (orientation: 'horizontal' | 'vertical') => defineComponent(() => () => h(Toolbar, { label: 'Format', orientation }, () => [
    h('button', { id: 'bold' }, 'Bold'),
    h('button', { id: 'italic' }, 'Italic'),
    h('input', { id: 'size' }),
    h('button', { id: 'link' }, 'Link'),
  ]))

  it('keeps one tab stop and moves with the arrows, Home and End', async () => {
    const wrapper = mount(App('horizontal'), { attachTo: document.body })
    await nextTick()
    const bar = wrapper.find('[role="toolbar"]')
    const tabs = () => wrapper.findAll('button, input').map(el => el.attributes('tabindex'))

    expect(bar.attributes('aria-label')).toBe('Format')
    expect(tabs()).toEqual(['0', '-1', '-1', '-1'])
    await bar.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement?.id).toBe('italic')
    await bar.trigger('keydown', { key: 'End' })
    expect(document.activeElement?.id).toBe('link')
    await bar.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement?.id).toBe('bold')
    await bar.trigger('keydown', { key: 'Home' })
    await bar.trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement?.id).toBe('link')
    await bar.trigger('keydown', { key: 'x' })

    await wrapper.find('#size').trigger('focusin')
    expect(tabs()).toEqual(['-1', '-1', '0', '-1'])
    await wrapper.find('#size').trigger('keydown', { key: 'ArrowRight' })
    expect(tabs()).toEqual(['-1', '-1', '0', '-1'])
    await bar.trigger('focusin')
    wrapper.unmount()
  })

  it('uses Up and Down when vertical and stays calm when empty', async () => {
    const wrapper = mount(App('vertical'), { attachTo: document.body })
    await nextTick()
    const bar = wrapper.find('[role="toolbar"]')
    await bar.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement?.id).toBe('italic')
    await bar.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement?.id).toBe('italic')
    wrapper.unmount()

    const count = ref(3)
    const growing = mount(defineComponent(() => () => h(Toolbar, { label: 'Grow' }, () => Array.from({ length: count.value }, (_, at) => h('button', { id: `b${at}` }, String(at))))), { attachTo: document.body })
    await nextTick()
    ;(growing.find('#b2').element as HTMLElement).focus()
    await growing.find('#b2').trigger('focusin')
    count.value = 1
    await nextTick()
    expect(growing.find('#b0').attributes('tabindex')).toBe('0')
    growing.unmount()

    const custom = mount(defineComponent(() => () => h(Toolbar, { label: 'Custom' }, () => [h('button', { id: 'one' }, '1'), h('span', { id: 'own', tabindex: 0, role: 'button' }, '2')])), { attachTo: document.body })
    await nextTick()
    await custom.find('[role="toolbar"]').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement?.id).toBe('own')
    await custom.find('[role="toolbar"]').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement?.id).toBe('one')
    custom.unmount()

    const empty = mount(Toolbar, { props: { label: 'Empty' }, attachTo: document.body })
    await empty.find('[role="toolbar"]').trigger('keydown', { key: 'ArrowRight' })
    empty.unmount()
  })
})

describe('Heading, Text and Link', () => {
  it('sets the tag by the level and the look by the size', () => {
    expect(mount(Heading, { props: { level: 1 }, slots: { default: 'Patients' } }).html()).toContain('<h1 data-scope="heading" data-part="root" data-size="xxl" class="m-heading">Patients</h1>')
    const own = mount(Heading, { props: { level: 3, size: 'sm', truncate: true } })
    expect(own.element.tagName).toBe('H3')
    expect(own.attributes()).toMatchObject({ 'data-size': 'sm', 'data-truncate': '' })
  })

  it('draws text with a tone, a weight and a clamp', () => {
    const text = mount(Text, { props: { as: 'span', tone: 'muted', weight: 'strong', mono: true, numeric: true, truncate: 2 } })
    expect(text.element.tagName).toBe('SPAN')
    expect(text.attributes()).toMatchObject({ 'data-tone': 'muted', 'data-weight': 'strong', 'data-clamp': '' })
    expect(text.attributes('style')).toContain('--_lines: 2')
    expect(mount(Text, { props: { truncate: true } }).attributes()).toHaveProperty('data-truncate')
  })

  it('opens an outside link in a new tab, uses the router inside and stays still when disabled', () => {
    const outside = mount(Link, { props: { href: 'https://momo.am' }, slots: { default: 'Site' } })
    expect(outside.attributes()).toMatchObject({ target: '_blank', rel: 'noopener noreferrer' })
    expect(outside.text()).toContain('opens in a new tab')

    const inside = mount(Link, { props: { to: '/patients' }, slots: { default: 'Patients' } })
    expect(inside.attributes('href')).toBe('/patients')
    expect(inside.attributes('target')).toBeUndefined()

    const RouterLink = defineComponent({ props: { to: String }, setup: (props, { slots }) => () => h('a', { 'href': props.to, 'data-router': '' }, slots.default?.()) })
    const routed = mount(Link, { props: { to: '/visits' }, global: { components: { RouterLink } } })
    expect(routed.attributes()).toMatchObject({ 'href': '/visits', 'data-router': '' })
    const away = mount(Link, { props: { to: '//cdn.momo.am/guide.pdf' }, global: { components: { RouterLink } } })
    expect(away.attributes()).toMatchObject({ href: '//cdn.momo.am/guide.pdf', target: '_blank' })
    expect(away.attributes('data-router')).toBeUndefined()
    expect(mount(Link, { props: { to: '/a', href: '/b' }, global: { components: { RouterLink } } }).attributes('data-router')).toBeUndefined()

    const off = mount(Link, { props: { href: 'https://momo.am', disabled: true } })
    expect(off.element.tagName).toBe('SPAN')
    expect(off.attributes()).toMatchObject({ 'role': 'link', 'aria-disabled': 'true' })
    expect(off.find('svg').exists()).toBe(false)
    expect(mount(Link, { props: { to: { name: 'home' } } }).attributes('href')).toBeUndefined()
  })
})
