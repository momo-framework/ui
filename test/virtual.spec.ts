import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref, watch } from 'vue'
import { Combobox, CommandPalette, DataTable, Select, Tree } from '../src/index.ts'
import { useVirtual } from '../src/composables/virtual.ts'

const ROW = 40
const HEAD = 40

function fakeScroller(height: number) {
  const scroller = document.createElement('div')
  let scrolled = 0
  Object.defineProperty(scroller, 'clientHeight', { value: height })
  Object.defineProperty(scroller, 'scrollTop', { get: () => scrolled, set: (value: number) => (scrolled = value) })
  scroller.getBoundingClientRect = () => ({ top: 0 }) as DOMRect
  return scroller
}

function fakeList(scroller: HTMLElement, drawn: () => number) {
  const list = document.createElement('div')
  list.getBoundingClientRect = () => ({ top: HEAD - scroller.scrollTop, height: drawn() }) as DOMRect
  return list
}

const frames = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)))

describe('useVirtual', () => {
  it('draws only the rows in view, keeps the height of the rest and follows the scroll', async () => {
    const scroller = fakeScroller(400)
    const enabled = ref(true)
    const count = ref(1000)
    let state!: ReturnType<typeof useVirtual>
    const list = fakeList(scroller, () => (state.range.value.end - state.range.value.start) * ROW + state.before.value + state.after.value)
    const scope = effectScope()
    scope.run(() => {
      state = useVirtual({ enabled: () => enabled.value, count: () => count.value, scroller: () => scroller, list: () => list, estimate: ROW, overscan: 2 })
    })
    await nextTick()
    await nextTick()

    expect(state.range.value).toEqual({ start: 0, end: 14 })
    expect(state.before.value).toBe(0)
    expect(state.after.value).toBe((1000 - 14) * ROW)

    scroller.scrollTop = HEAD + ROW * 100
    scroller.dispatchEvent(new Event('scroll'))
    await frames()
    expect(state.range.value).toEqual({ start: 98, end: 112 })
    expect(state.before.value).toBe(98 * ROW)

    state.scrollTo(500)
    expect(scroller.scrollTop).toBe(HEAD + 501 * ROW - 400)
    state.scrollTo(10)
    expect(scroller.scrollTop).toBe(HEAD + 10 * ROW)
    state.scrollTo(12)
    expect(scroller.scrollTop).toBe(HEAD + 10 * ROW)

    count.value = 5
    await frames()
    expect(state.range.value.end).toBe(5)

    enabled.value = false
    await nextTick()
    expect(state.range.value).toEqual({ start: 0, end: 5 })
    expect(state.before.value + state.after.value).toBe(0)
    state.scrollTo(3)
    scope.stop()
  })

  it('waits for its elements and works without ResizeObserver', async () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const scroller = ref<HTMLElement | null>(null)
    let state!: ReturnType<typeof useVirtual>
    const scope = effectScope()
    scope.run(() => {
      state = useVirtual({ enabled: () => true, count: () => 3, scroller: () => scroller.value, list: () => null, estimate: ROW })
    })
    await nextTick()
    state.measure()
    state.scrollTo(1)
    scroller.value = fakeScroller(100)
    await nextTick()
    await nextTick()
    state.measure()
    expect(state.range.value).toEqual({ start: 0, end: 3 })
    scope.stop()
    vi.unstubAllGlobals()
  })
})

describe('useVirtual disposed before it starts', () => {
  it('leaves no scroll listener and no ResizeObserver on a scroller that outlives it', async () => {
    const scroller = fakeScroller(400)
    const added = vi.spyOn(scroller, 'addEventListener')
    const observed = new Set<Element>()
    const Observer = vi.fn(function (this: ResizeObserver) {
      const own = new Set<Element>()
      this.observe = (element: Element) => void [own, observed].forEach(set => set.add(element))
      this.disconnect = () => own.forEach(element => observed.delete(element))
    })
    vi.stubGlobal('ResizeObserver', Observer)
    const scroller2 = ref<HTMLElement>(scroller)
    const scope = effectScope()
    scope.run(() => useVirtual({ enabled: () => true, count: () => 100, scroller: () => scroller2.value, list: () => fakeList(scroller, () => 0), estimate: ROW }))
    scope.stop()
    await nextTick()
    await frames()
    expect(added).not.toHaveBeenCalled()
    expect(Observer).not.toHaveBeenCalled()
    expect(observed.size).toBe(0)

    const live = effectScope()
    live.run(() => useVirtual({ enabled: () => true, count: () => 100, scroller: () => scroller2.value, list: () => fakeList(scroller, () => 0), estimate: ROW }))
    const next = fakeScroller(300)
    scroller2.value = next
    await nextTick()
    await nextTick()
    expect([...observed][0]).toBe(next)
    expect(observed.size).toBe(2)
    live.stop()
    expect(observed.size).toBe(0)
    vi.unstubAllGlobals()
  })
})

describe('DataTable virtual', () => {
  it('renders a window of a long list with the row count and the row index for screen readers', async () => {
    const rows = Array.from({ length: 1000 }, (_, id) => ({ id, name: `Patient ${id}` }))
    const wrapper = mount(DataTable, { props: { rows, columns: [{ key: 'name', label: 'Name' }], rowKey: 'id', virtual: true, label: 'Patients' }, attachTo: document.body })
    await nextTick()
    await nextTick()

    const body = wrapper.findAll('tbody tr[data-part="row"]')
    expect(body.length).toBeLessThan(40)
    expect(wrapper.find('table').attributes('aria-rowcount')).toBe('1001')
    expect(body[0]!.attributes('aria-rowindex')).toBe('2')
    const spacer = wrapper.find('tr[data-part="spacer"]')
    expect(spacer.attributes('aria-hidden')).toBe('true')
    expect(spacer.attributes('style')).toMatch(/height: \d+px/)
    wrapper.unmount()
  })
})

describe('DataTable virtual reorder', () => {
  it('drops a dragged row by its place in the whole list, also after a scroll past it', async () => {
    const rows = Array.from({ length: 100 }, (_, id) => ({ id, name: `Patient ${id}` }))
    const wrapper = mount(DataTable, { props: { rows, columns: [{ key: 'name', label: 'Name' }], rowKey: 'id', virtual: true, reorderable: true, label: 'Patients' }, attachTo: document.body })
    const root = wrapper.find('[data-scope="table"][data-part="root"]').element as HTMLElement
    let top = 0
    Object.defineProperty(root, 'scrollTop', { configurable: true, get: () => top, set: (value: number) => (top = value) })
    wrapper.find('tbody').element.getBoundingClientRect = () => ({ top: -top, height: 0 }) as DOMRect
    const scrollTo = async (row: number) => {
      top = row * ROW
      root.dispatchEvent(new Event('scroll'))
      await frames()
      await nextTick()
      wrapper.findAll('tbody tr[data-part="row"]').forEach((tr, i) => {
        tr.element.getBoundingClientRect = () => ({ top: i * ROW, height: ROW }) as DOMRect
      })
    }
    const first = () => Number(wrapper.find('[data-part="grip"]').attributes('data-key'))
    await nextTick()
    await nextTick()

    await scrollTo(50)
    expect(first()).toBe(44)
    await wrapper.find('[data-part="grip"][data-key="50"]').trigger('pointerdown', { button: 0 })
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 2.5 * ROW }))
    await nextTick()
    window.dispatchEvent(new MouseEvent('pointerup'))
    await nextTick()
    const moved = (wrapper.emitted('reorder')?.[0]?.[0] ?? []) as number[]
    expect(moved.slice(44, 48)).toEqual([44, 45, 50, 46])

    await wrapper.setProps({ rows: moved.map(id => rows[id]!) })
    await scrollTo(50)
    await wrapper.find('[data-part="grip"][data-key="47"]').trigger('pointerdown', { button: 0 })
    await scrollTo(80)
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 0.5 * ROW + 1 }))
    await nextTick()
    window.dispatchEvent(new MouseEvent('pointerup'))
    const after = wrapper.emitted('reorder')?.[1]?.[0] as number[]
    expect(after.indexOf(47)).toBe(74)
    expect(after[73]).toBe(74)
    wrapper.unmount()
  })
})

describe('Select virtual', () => {
  it('draws a window of a long list of options with their groups', async () => {
    const options = Array.from({ length: 2000 }, (_, at) => ({ value: at, label: `Code ${at}`, group: at < 1000 ? 'First' : 'Second' }))
    const wrapper = mount(Select, { props: { options, virtual: true, ariaLabel: 'Code' }, attachTo: document.body })
    await wrapper.find('[data-part="trigger"]').trigger('click')
    await nextTick()
    await nextTick()

    const drawn = document.querySelectorAll('[role="option"]')
    expect(drawn.length).toBeGreaterThan(0)
    expect(drawn.length).toBeLessThan(40)
    expect(document.querySelector('[data-scope="select"][data-part="group"]')?.textContent).toBe('First')
    expect(document.querySelector<HTMLElement>('[data-scope="select"][data-part="spacer"]')?.style.height).toMatch(/px$/)
    expect(drawn[0]!.getAttribute('aria-setsize')).toBe('2000')
    expect(drawn[0]!.getAttribute('aria-posinset')).toBe('1')
    wrapper.unmount()
  })
})

describe('useVirtual on a list that scrolls itself', () => {
  it('reads the offset from the scroll of the list', async () => {
    const list = fakeScroller(400)
    Object.defineProperty(list, 'scrollHeight', { get: () => 1000 * ROW })
    let state!: ReturnType<typeof useVirtual>
    const scope = effectScope()
    scope.run(() => {
      state = useVirtual({ enabled: () => true, count: () => 1000, scroller: () => list, list: () => list, estimate: ROW, overscan: 2 })
    })
    await nextTick()
    await nextTick()
    list.scrollTop = ROW * 100
    list.dispatchEvent(new Event('scroll'))
    await frames()
    expect(state.range.value.start).toBe(98)
    state.scrollTo(0)
    expect(list.scrollTop).toBe(0)
    scope.stop()
  })
})

describe('Tree virtual', () => {
  const nodes = Array.from({ length: 1000 }, (_, at) => ({ id: `n${at}`, label: `Node ${at}` }))

  it('draws a window, keeps one tab stop in it and walks past its edge', async () => {
    const wrapper = mount(Tree, { props: { nodes, virtual: true, label: 'Files' }, attachTo: document.body })
    await nextTick()
    await nextTick()

    const items = () => wrapper.findAll('[role="treeitem"]')
    expect(wrapper.attributes('data-virtual')).toBe('')
    expect(items().length).toBeLessThan(40)
    expect(items().filter(item => item.attributes('tabindex') === '0')).toHaveLength(1)
    expect(wrapper.find('[data-part="spacer"]').attributes('role')).toBe('none')

    await items()[0]!.trigger('keydown', { key: 'End' })
    await nextTick()
    await frames()
    await nextTick()
    expect(items().some(item => item.attributes('data-node-id') === 'n999')).toBe(true)
    wrapper.unmount()
  })

  it('gives the tab stop to the first drawn row when the current one is out of view', async () => {
    const wrapper = mount(Tree, { props: { nodes, virtual: true, selected: 'n900' }, attachTo: document.body })
    await nextTick()
    await nextTick()
    const stops = wrapper.findAll('[role="treeitem"][tabindex="0"]')
    expect(stops).toHaveLength(1)
    expect(stops[0]!.attributes('data-node-id')).toBe('n0')
    wrapper.unmount()
  })
})

describe('Combobox virtual', () => {
  it('draws a window of the found options and moves the window with the arrows', async () => {
    const options = Array.from({ length: 3000 }, (_, at) => ({ value: at, label: `Street ${at}` }))
    const wrapper = mount(Combobox, { props: { options, virtual: true, debounce: 0, placeholder: 'Street' }, attachTo: document.body })
    await wrapper.find('input').setValue('Str')
    await nextTick()
    await nextTick()

    const drawn = () => document.querySelectorAll('[role="option"]')
    expect(drawn().length).toBeLessThan(40)
    expect(drawn()[0]!.getAttribute('aria-setsize')).toBe('3000')
    expect(document.querySelector<HTMLElement>('[data-scope="combobox"][data-part="spacer"]')?.style.height).toMatch(/px$/)

    await wrapper.find('input').trigger('keydown', { key: 'ArrowUp' })
    await nextTick()
    await frames()
    expect(wrapper.find('input').attributes('aria-activedescendant')).toMatch(/-2999$/)
    wrapper.unmount()
  })
})

describe('useVirtual edges', () => {
  it('shows the last rows after the list shrinks under a deep scroll', async () => {
    const scroller = fakeScroller(400)
    const count = ref(10_000)
    const scope = effectScope()
    const state = scope.run(() => useVirtual({ enabled: () => true, count: () => count.value, scroller: () => scroller, list: () => null, estimate: ROW }))!
    scroller.scrollTop = 9_000 * ROW
    state.measure()
    count.value = 3
    expect(state.range.value).toEqual({ start: 0, end: 3 })
    scope.stop()
  })

  it('keeps the same range object while the window does not move', async () => {
    const scroller = fakeScroller(400)
    const scope = effectScope()
    let state!: ReturnType<typeof useVirtual>
    scope.run(() => {
      state = useVirtual({ enabled: () => true, count: () => 1000, scroller: () => scroller, list: () => fakeList(scroller, () => (state.range.value.end - state.range.value.start) * ROW + state.before.value + state.after.value), estimate: ROW })
    })
    await nextTick()
    await nextTick()
    const first = state.range.value
    scroller.scrollTop = 5
    state.measure()
    expect(state.range.value).toBe(first)
    scroller.scrollTop = 2000
    state.measure()
    expect(state.range.value).not.toBe(first)
    scope.stop()
  })

  it('does not take the height of a short list that scrolls itself as the height of its rows', async () => {
    const list = document.createElement('div')
    let rows = 2
    Object.defineProperty(list, 'clientHeight', { value: 300 })
    Object.defineProperty(list, 'scrollHeight', { get: () => Math.max(300, rows * ROW) })
    const count = ref(2)
    const scope = effectScope()
    const state = scope.run(() => useVirtual({ enabled: () => true, count: () => count.value, scroller: () => list, list: () => list, estimate: ROW }))!
    state.measure()
    rows = 10_000
    count.value = 10_000
    list.scrollTop = 9_990 * ROW
    state.measure()
    expect(state.range.value.end).toBe(10_000)
    scope.stop()
  })

  it('watches the list it is given, also after the list is replaced', async () => {
    const watched = new Set<Element>()
    vi.stubGlobal('ResizeObserver', vi.fn(function (this: ResizeObserver) {
      this.observe = (element: Element) => void watched.add(element)
      this.disconnect = () => watched.clear()
    }))
    const scroller = fakeScroller(400)
    const list = ref(fakeList(scroller, () => 0))
    const scope = effectScope()
    scope.run(() => useVirtual({ enabled: () => true, count: () => 10, scroller: () => scroller, list: () => list.value, estimate: ROW }))
    await nextTick()
    await nextTick()
    expect(watched.has(list.value)).toBe(true)
    list.value = fakeList(scroller, () => 0)
    await nextTick()
    await nextTick()
    expect(watched.has(list.value)).toBe(true)
    scope.stop()
    vi.unstubAllGlobals()
  })
})

describe('useVirtual while the popup is drawn smaller', () => {
  it('counts rows by their own size, not by the size on the screen', async () => {
    const SHRINK = 0.95
    const scroller = fakeScroller(400)
    const list = document.createElement('div')
    const count = 5000
    Object.defineProperty(list, 'offsetHeight', { value: count * ROW })
    list.getBoundingClientRect = () => ({ top: -scroller.scrollTop * SHRINK, height: count * ROW * SHRINK }) as DOMRect
    let state!: ReturnType<typeof useVirtual>
    const scope = effectScope()
    scope.run(() => {
      state = useVirtual({ enabled: () => true, count: () => count, scroller: () => scroller, list: () => list, estimate: ROW, overscan: 2 })
    })
    await nextTick()
    await nextTick()
    state.scrollTo(count - 1)
    expect(state.range.value.end).toBe(count)
    scope.stop()
  })
})

describe('useVirtual with rows of different height', () => {
  function laidOut(heightOf: (index: number) => number, count: number, viewport = 400) {
    const scroller = fakeScroller(viewport)
    const list = document.createElement('div')
    scroller.append(list)
    let state!: ReturnType<typeof useVirtual>
    const scope = effectScope()
    const top = () => HEAD - scroller.scrollTop
    list.getBoundingClientRect = () => ({ top: top(), height: 0 }) as DOMRect
    const draw = () => {
      const { start, end } = state.range.value
      list.replaceChildren(...Array.from({ length: end - start }, (_, at) => {
        const item = document.createElement('p')
        const above = () => state.before.value + Array.from({ length: at }, (_, index) => heightOf(start + index)).reduce((sum, height) => sum + height, 0)
        item.getBoundingClientRect = () => ({ top: top() + above(), bottom: top() + above() + heightOf(start + at) }) as DOMRect
        return item
      }))
      Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: HEAD + state.before.value + state.after.value + Array.from({ length: end - start }, (_, at) => heightOf(start + at)).reduce((sum, height) => sum + height, 0) })
    }
    scope.run(() => {
      state = useVirtual({ enabled: () => true, count: () => count, scroller: () => scroller, list: () => list, estimate: ROW, overscan: 2 })
      watch([state.range, state.before, state.after], draw, { immediate: true, flush: 'pre' })
    })
    const settle = async () => {
      for (let at = 0; at < 6; at++) {
        await frames()
        await nextTick()
      }
    }
    const scroll = async (to: number) => {
      scroller.scrollTop = to
      scroller.dispatchEvent(new Event('scroll'))
      await settle()
    }
    const placeOf = (index: number) => list.children[index - state.range.value.start]!.getBoundingClientRect()
    return { scroller, state, scope, settle, scroll, placeOf }
  }

  it('lands on the last row and keeps the rows in view in place on the way back', async () => {
    const heightOf = (index: number) => 20 + (index % 7) * 30
    const { scroller, state, scope, settle, scroll, placeOf } = laidOut(heightOf, 500)
    await settle()
    state.scrollTo(499)
    await settle()
    expect(state.range.value.end).toBe(500)
    expect(Math.round(placeOf(499).bottom)).toBe(400)

    for (let step = 0; step < 20; step++) {
      const index = state.range.value.start + 4
      const was = placeOf(index).top
      await scroll(scroller.scrollTop - 50)
      expect(Math.abs(placeOf(index).top - was - 50)).toBeLessThan(1)
    }

    await scroll(scroller.scrollHeight - 400)
    await scroll(scroller.scrollHeight - 400)
    expect(Math.round(placeOf(499).bottom)).toBe(400)
    scope.stop()
  })

  it('measures again when the density of all rows changes', async () => {
    let height = 40
    const { state, scope, settle, scroll } = laidOut(() => height, 100)
    await settle()
    await scroll(1000)
    height = 60
    await scroll(1010)
    const { start, end } = state.range.value
    expect(state.before.value).toBe(start * 60)
    expect(state.after.value).toBe((100 - end) * 60)
    scope.stop()
  })
})

describe('the components that measure their rows', () => {
  const HEIGHT = 50

  afterEach(() => vi.restoreAllMocks())

  it('Tree and CommandPalette take the real height of a row instead of the guess', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const at = [...(this.parentElement?.children ?? [])].filter(item => !item.matches('[data-part="spacer"]')).indexOf(this)
      return { top: at * HEIGHT, bottom: (at + 1) * HEIGHT, height: 0 } as DOMRect
    })
    const tree = mount(Tree, { attachTo: document.body, props: { 'virtual': true, 'aria-label': 'Pages', 'nodes': Array.from({ length: 200 }, (_, id) => ({ id: String(id), label: `Page ${id}` })) } })
    const palette = mount(CommandPalette, { attachTo: document.body, props: { open: true, shortcut: false, virtual: true, commands: Array.from({ length: 200 }, (_, id) => ({ id: String(id), label: `Command ${id}` })) } })
    for (let turn = 0; turn < 4; turn++) {
      await frames()
      await nextTick()
    }
    for (const role of ['treeitem', 'option']) {
      const rows = document.querySelectorAll(`[role="${role}"]`)
      const after = [...rows[rows.length - 1]!.closest(`[role="${role === 'treeitem' ? 'tree' : 'listbox'}"]`)!.querySelectorAll<HTMLElement>('[data-part="spacer"]')].at(-1)!
      expect(after.style.height, role).toBe(`${(200 - rows.length) * HEIGHT}px`)
    }
    tree.unmount()
    palette.unmount()
  })
})
