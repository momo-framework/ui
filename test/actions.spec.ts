import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { Actions, ButtonGroup, ICON, Toolbar } from '../src/index.ts'
import type { MenuItem } from '../src/index.ts'
import { fitting, useFitting } from '../src/composables/room.ts'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('the room for actions', () => {
  it('keeps all when they fit and leaves a place for the menu when they do not', () => {
    expect(fitting([50, 50, 50], 170, 10, 30)).toBe(3)
    expect(fitting([50, 50, 50], 169, 10, 30)).toBe(2)
    expect(fitting([50, 50, 50], 100, 10, 30)).toBe(1)
    expect(fitting([50, 50, 50], 40, 10, 30)).toBe(0)
    expect(fitting([], 0, 10, 30)).toBe(0)
  })

  it('waits for a host', () => {
    const shown = ref<number>()
    mount(defineComponent({
      setup: () => {
        shown.value = useFitting({ count: () => 3, look: () => null, host: () => null, own: '[data-action]' }).value
        return () => null
      },
    })).unmount()
    expect(shown.value).toBe(3)
  })
})

describe('Actions', () => {
  function bar(items: MenuItem[], props: Record<string, unknown> = {}, host = 'MToolbar') {
    const room = ref(300)
    const observers = new Set<() => void>()
    vi.stubGlobal('ResizeObserver', class {
      constructor(readonly changed: () => void) {}

      observe() {
        observers.add(this.changed)
      }

      disconnect() {
        observers.delete(this.changed)
      }
    })
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => room.value)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.dataset.action === 'more' ? 40 : 100
    })
    const picked = vi.fn()
    const list = ref(items)
    const wrapper = mount(defineComponent({
      components: { MToolbar: Toolbar, MButtonGroup: ButtonGroup, MActions: Actions },
      setup: () => ({ list, props, picked }),
      template: `<${host} label="Bar" v-bind="props.host"><i>own</i><MActions :items="list" v-bind="props" @select="picked($event.label)" /></${host}>`,
    }), { attachTo: document.body })
    const resize = async (width: number) => {
      room.value = width
      observers.forEach(changed => changed())
      await nextTick()
    }
    const buttons = () => wrapper.findAll('[data-action]').map(element => element.attributes('data-action'))
    return { wrapper, resize, picked, buttons, list }
  }

  it('moves what has no room into the menu and back, and tells which one was chosen', async () => {
    const called = vi.fn()
    const { wrapper, resize, picked, buttons, list } = bar([{ label: 'Copy', onSelect: called }, { label: 'Paste' }, { label: 'Open', items: [{ label: 'In a tab' }] }, { label: 'Site', href: '/site' }])
    await nextTick()
    expect(buttons()).toEqual(['0', 'more'])
    await wrapper.get('[data-action="0"]').trigger('click')
    expect(called).toHaveBeenCalledOnce()
    await wrapper.get('[data-action="more"] button').trigger('click')
    const menu = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    expect(menu.map(item => item.textContent?.trim())).toEqual(['Paste', 'Open', 'Site'])
    menu[0]!.click()
    await nextTick()
    expect(picked.mock.calls).toEqual([['Copy'], ['Paste']])

    await resize(1000)
    expect(buttons()).toEqual(['0', '1', '2', '3'])
    expect(wrapper.get('[data-action="3"]').attributes('href')).toBe('/site')
    await wrapper.get('[data-action="2"] button').trigger('click')
    document.querySelector<HTMLElement>('[role="menuitem"]')!.click()
    expect(picked).toHaveBeenLastCalledWith('In a tab')

    list.value = []
    await nextTick()
    await nextTick()
    expect(buttons()).toEqual([])
    list.value = [{ label: 'One' }]
    await nextTick()
    await nextTick()
    expect(buttons()).toEqual(['0'])
    wrapper.unmount()
  })

  it('shows only icons when compact and takes the look of its group', async () => {
    const { wrapper, resize } = bar([{ label: 'Copy', icon: ICON.check, checked: true }, { label: 'Open', icon: ICON.check, items: [{ label: 'In a tab' }] }, { label: 'Text' }], { compact: true, host: { variant: 'outline', size: 'sm' } }, 'MButtonGroup')
    await resize(1000)
    const copy = wrapper.get('[data-action="0"]')
    expect([copy.text(), copy.attributes('aria-label'), copy.attributes('title'), copy.attributes('aria-pressed'), copy.attributes('data-variant'), copy.attributes('data-size')]).toEqual(['', 'Copy', 'Copy', 'true', 'outline', 'sm'])
    expect(wrapper.get('[data-action="1"] button').attributes('aria-label')).toBe('Open')
    expect(wrapper.get('[data-action="2"]').text()).toBe('Text')
    expect(wrapper.get('[role="group"]').attributes('data-fitted')).toBe('')
    wrapper.unmount()
  })

  it('counts the room again when the size changes', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(250)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.dataset.size === 'lg' ? 150 : 100
    })
    const size = ref<'sm' | 'lg'>('sm')
    const items = [{ label: 'A' }, { label: 'B' }]
    const wrapper = mount(() => h(Toolbar, { label: 'Bar' }, () => h(Actions, { items, size: size.value })), { attachTo: document.body })
    await flushPromises()
    const shown = () => wrapper.findAll('[data-action]').map(element => element.attributes('data-action'))
    expect(shown()).toEqual(['0', '1'])
    size.value = 'lg'
    await flushPromises()
    expect(shown()).toContain('more')
    size.value = 'sm'
    await flushPromises()
    expect(shown()).toEqual(['0', '1'])
    wrapper.unmount()
  })

  it('keeps every button in a column', async () => {
    const { wrapper, resize, buttons } = bar([{ label: 'A' }, { label: 'B' }, { label: 'C' }, { label: 'D' }])
    ;(wrapper.get('[role="toolbar"]').element as HTMLElement).style.flexDirection = 'column'
    await resize(120)
    expect(buttons()).toEqual(['0', '1', '2', '3'])
    vi.stubGlobal('ResizeObserver', undefined)
    mount(Actions, { props: { items: [{ label: 'A' }] }, attachTo: document.body }).unmount()
    wrapper.unmount()
  })
})
