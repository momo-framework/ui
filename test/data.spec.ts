import { mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import MomoUI, { DataTable, Pagination, SelectionBar } from '../src/index.ts'
import { edgeSpeed } from '../src/components/DataTable.drag.ts'

const frame = () => new Promise<void>(done => requestAnimationFrame(() => done()))
import type { Column } from '../src/index.ts'

interface Patient {
  id: number
  name: string
  visits: number | null
}

const rows: Patient[] = [
  { id: 1, name: 'Narek', visits: 3 },
  { id: 2, name: 'anna', visits: null },
  { id: 3, name: 'Karen', visits: 12 },
]

const columns: Column<Patient>[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'visits', label: 'Visits', sortable: true, align: 'end' },
]

const names = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('tbody tr').map(tr => tr.find('td:not([data-part="select"], [data-part="handle"])').text())

describe('DataTable', () => {
  it('moves a row with the arrows on its handle and reports the new order', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: document.body })
    const grips = () => wrapper.findAll('[data-part="grip"]')

    expect(grips()).toHaveLength(3)
    await grips()[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('reorder')).toEqual([[[2, 1, 3]]])
    expect(names(wrapper)).toEqual(['anna', 'Narek', 'Karen'])
    expect(document.activeElement?.getAttribute('data-key')).toBe('1')

    await grips()[0]!.trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('reorder')).toHaveLength(1)

    await wrapper.setProps({ rows: [rows[1]!, rows[0]!, rows[2]!] })
    expect(names(wrapper)).toEqual(['anna', 'Narek', 'Karen'])
    wrapper.unmount()
  })

  it('drags a row by its handle below the row under the pointer', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: document.body })
    wrapper.findAll('tbody tr').forEach((tr, i) => {
      tr.element.getBoundingClientRect = () => ({ top: i * 40, height: 40, bottom: i * 40 + 40, left: 0, right: 100, width: 100, x: 0, y: i * 40, toJSON: () => ({}) })
    })
    const grip = wrapper.find('[data-part="grip"][data-key="1"]')

    await grip.trigger('pointerdown', { button: 0, pointerId: 1 })
    expect(wrapper.find('tbody tr').attributes('data-dragging')).toBeDefined()
    await grip.trigger('pointermove', { clientY: 110, pointerId: 1 })
    await grip.trigger('pointerup', { pointerId: 1 })

    expect(wrapper.emitted('reorder')).toEqual([[[2, 3, 1]]])
    expect(names(wrapper)).toEqual(['anna', 'Karen', 'Narek'])
    wrapper.unmount()
  })

  it('drags a row up past several rows while the pointer leaves the handle', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: document.body })
    wrapper.findAll('tbody tr').forEach((tr, i) => {
      tr.element.getBoundingClientRect = () => ({ top: i * 40, height: 40, bottom: i * 40 + 40, left: 0, right: 100, width: 100, x: 0, y: i * 40, toJSON: () => ({}) })
    })

    await wrapper.find('[data-part="grip"][data-key="3"]').trigger('pointerdown', { button: 0, pointerId: 1 })
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 50 }))
    await nextTick()
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 5 }))
    await nextTick()
    window.dispatchEvent(new MouseEvent('pointerup'))
    await nextTick()

    expect(wrapper.emitted('reorder')).toEqual([[[3, 1, 2]]])
    wrapper.unmount()
  })

  it('lets go of the window when unmounted in the middle of a drag', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true } })
    await wrapper.find('[data-part="grip"][data-key="1"]').trigger('pointerdown', { button: 0, pointerId: 1 })
    wrapper.unmount()
    window.dispatchEvent(new MouseEvent('pointerup'))
    expect(wrapper.emitted('reorder')).toBeUndefined()
  })

  it('keeps the order when a drag ends where it began, is cancelled or never began', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: document.body })
    wrapper.findAll('tbody tr').forEach((tr, i) => {
      tr.element.getBoundingClientRect = () => ({ top: i * 40, height: 40, bottom: i * 40 + 40, left: 0, right: 100, width: 100, x: 0, y: i * 40, toJSON: () => ({}) })
    })
    const grip = wrapper.find('[data-part="grip"][data-key="1"]')

    await grip.trigger('pointermove', { clientY: 110, pointerId: 1 })
    await grip.trigger('pointerup', { pointerId: 1 })
    await grip.trigger('pointerdown', { button: 2, pointerId: 1 })
    expect(wrapper.find('tbody tr').attributes('data-dragging')).toBeUndefined()

    await grip.trigger('pointerdown', { button: 0, pointerId: 1 })
    await grip.trigger('pointermove', { clientY: 10, pointerId: 1 })
    await grip.trigger('pointerup', { pointerId: 1 })

    await grip.trigger('pointerdown', { button: 0, pointerId: 1 })
    await grip.trigger('pointermove', { clientY: 110, pointerId: 1 })
    await grip.trigger('pointercancel', { pointerId: 1 })

    expect(wrapper.emitted('reorder')).toBeUndefined()
    expect(names(wrapper)).toEqual(['Narek', 'anna', 'Karen'])
    wrapper.unmount()
  })

  it('lifts the dragged row under the pointer, moves the rows it passes and lands it with a settle', async () => {
    vi.useFakeTimers()
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: document.body })
    wrapper.findAll('tbody tr').forEach((tr) => {
      tr.element.getBoundingClientRect = () => {
        const shift = Number(/translate3d\(0, (-?[\d.]+)px/.exec((tr.element as HTMLElement).style.transform)?.[1] ?? 0)
        const top = [...(tr.element.parentElement as HTMLElement).children].indexOf(tr.element) * 40 + shift
        return { top, height: 40, bottom: top + 40, left: 0, right: 100, width: 100, x: 0, y: top, toJSON: () => ({}) }
      }
    })
    const row = (key: string) => wrapper.find(`tbody tr[data-key="${key}"]`)

    await wrapper.find('[data-part="grip"][data-key="1"]').trigger('pointerdown', { button: 0, clientY: 20 })
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 110 }))
    vi.advanceTimersByTime(17)
    await nextTick()
    expect(wrapper.find('[data-scope="table"][data-part="root"]').attributes('data-reordering')).toBeDefined()
    expect([row('1').attributes('style'), row('2').attributes('style'), row('3').attributes('style')]).toEqual([
      'transform: translate3d(0, 80px, 0);',
      'transform: translate3d(0, -40px, 0);',
      'transform: translate3d(0, -40px, 0);',
    ])
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 400 }))
    vi.advanceTimersByTime(17)
    await nextTick()
    expect(row('1').attributes('style')).toBe('transform: translate3d(0, 80px, 0);')

    window.dispatchEvent(new MouseEvent('pointerup'))
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('reorder')).toEqual([[[2, 3, 1]]])
    expect(row('1').attributes('style')).toBe('transform: translate3d(0, 0px, 0);')
    expect(wrapper.find('[data-part="root"]').attributes('data-instant')).toBeDefined()
    expect(wrapper.find('[aria-live="assertive"]').text()).toBe('Row moved to place 3 of 3')

    vi.advanceTimersByTime(20)
    await nextTick()
    expect(row('1').attributes('style')).toBeUndefined()
    expect(row('1').attributes('data-settling')).toBeDefined()
    vi.advanceTimersByTime(300)
    await nextTick()
    expect(row('1').attributes('data-settling')).toBeUndefined()
    vi.useRealTimers()
    wrapper.unmount()
  })

  it('puts the row back on Escape and ignores other keys', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: document.body })
    wrapper.findAll('tbody tr').forEach((tr, i) => {
      tr.element.getBoundingClientRect = () => ({ top: i * 40, height: 40, bottom: i * 40 + 40, left: 0, right: 100, width: 100, x: 0, y: i * 40, toJSON: () => ({}) })
    })
    await wrapper.find('[data-part="grip"][data-key="3"]').trigger('pointerdown', { button: 0, clientY: 100 })
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 10 }))
    await frame()
    expect(wrapper.find('tbody tr[data-key="1"]').attributes('style')).toBe('transform: translate3d(0, 40px, 0);')
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: -300 }))
    await frame()
    expect(wrapper.find('tbody tr[data-key="3"]').attributes('style')).toBe('transform: translate3d(0, -80px, 0);')
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
    await nextTick()
    window.dispatchEvent(new MouseEvent('pointerup'))
    await nextTick()

    expect(wrapper.emitted('reorder')).toBeUndefined()
    expect(wrapper.find('tbody tr[data-key="1"]').attributes('style')).toBeUndefined()
    expect(wrapper.find('tbody tr[data-key="3"]').attributes('data-settling')).toBeDefined()
    wrapper.unmount()
  })

  it('scrolls its scrolling frame while the pointer rests near an edge', async () => {
    const frames: FrameRequestCallback[] = []
    const ask = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback)
      return frames.length
    })
    const host = document.createElement('div')
    host.style.overflowY = 'auto'
    Object.defineProperties(host, { scrollHeight: { value: 1000 }, clientHeight: { value: 200 } })
    host.getBoundingClientRect = () => ({ top: 0, height: 200, bottom: 200, left: 0, right: 100, width: 100, x: 0, y: 0, toJSON: () => ({}) })
    document.body.append(host)
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: host })
    wrapper.findAll('tbody tr').forEach((tr, i) => {
      tr.element.getBoundingClientRect = () => ({ top: i * 40 - host.scrollTop, height: 40, bottom: i * 40 + 40 - host.scrollTop, left: 0, right: 100, width: 100, x: 0, y: i * 40, toJSON: () => ({}) })
    })

    frames.length = 0
    await wrapper.find('[data-part="grip"][data-key="1"]').trigger('pointerdown', { button: 0, clientY: 20 })
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 100 }))
    frames.shift()?.(0)
    frames.shift()?.(16)
    expect(host.scrollTop).toBe(0)
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 199 }))
    frames.shift()?.(32)
    expect(host.scrollTop).toBeGreaterThan(0)
    window.dispatchEvent(new MouseEvent('pointercancel'))
    await nextTick()
    const left = frames.length
    frames.shift()?.(48)
    expect(frames.length).toBe(left - 1)
    expect(wrapper.emitted('reorder')).toBeUndefined()

    ask.mockRestore()
    wrapper.unmount()
    host.remove()
  })

  it('speeds the scroll up the closer the pointer gets to an edge', () => {
    const frame = { top: 100, bottom: 500 }
    expect(edgeSpeed(300, frame)).toBe(0)
    expect(edgeSpeed(124, frame)).toBe(-8)
    expect(edgeSpeed(40, frame)).toBe(-16)
    expect(edgeSpeed(476, frame)).toBe(8)
    expect(edgeSpeed(900, frame)).toBe(16)
  })

  it('tells the new place of a row moved with the arrows', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: document.body })
    await wrapper.find('[data-part="grip"][data-key="1"]').trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.find('[aria-live="assertive"]').text()).toBe('Row moved to place 2 of 3')
    wrapper.unmount()
  })

  it('spans the empty row over the grip column too', () => {
    const wrapper = mount(DataTable, { props: { rows: [], columns, rowKey: 'id', reorderable: true } })
    expect(wrapper.find('td[data-part="empty"]').attributes('colspan')).toBe(String(columns.length + 1))
  })

  it('moves no row past the ends with the arrows', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true } })
    await wrapper.find('[data-part="grip"][data-key="1"]').trigger('keydown', { key: 'ArrowUp' })
    await wrapper.find('[data-part="grip"][data-key="3"]').trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('reorder')).toBeUndefined()
  })

  it('ignores the local sort while rows are reorderable', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true, sort: { key: 'name', direction: 'asc' } } })
    expect(names(wrapper)).toEqual(['Narek', 'anna', 'Karen'])
  })

  it('sorts locally ascending, descending and back, empty values last', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, 'rowKey': 'id', 'sort': null, 'onUpdate:sort': (s: unknown) => wrapper.setProps({ sort: s as null }) } })
    const header = () => wrapper.findAll('th')[1]!

    await header().find('button').trigger('click')
    expect(header().attributes('aria-sort')).toBe('ascending')
    expect(names(wrapper)).toEqual(['Narek', 'Karen', 'anna'])

    await header().find('button').trigger('click')
    expect(header().attributes('aria-sort')).toBe('descending')
    expect(names(wrapper)).toEqual(['Karen', 'Narek', 'anna'])

    await wrapper.findAll('th')[0]!.find('button').trigger('click')
    expect(names(wrapper)).toEqual(['anna', 'Karen', 'Narek'])

    await wrapper.findAll('th')[0]!.find('button').trigger('click')
    await wrapper.findAll('th')[0]!.find('button').trigger('click')
    expect(names(wrapper)).toEqual(['Narek', 'anna', 'Karen'])
  })

  it('leaves the order to the server and only reports the sort', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', sorting: 'server' } })
    await wrapper.findAll('th')[0]!.find('button').trigger('click')

    expect(wrapper.emitted('update:sort')).toEqual([[{ key: 'name', direction: 'asc' }]])
    expect(names(wrapper)).toEqual(['Narek', 'anna', 'Karen'])
  })

  it('selects rows one by one and all at once, with an indeterminate header box', async () => {
    const wrapper = mount(DataTable, {
      props: { rows, columns, 'rowKey': 'id', 'selectable': 'multiple' as const, 'selection': [], 'onUpdate:selection': (s: unknown) => wrapper.setProps({ selection: s as number[] }) },
    })
    const boxes = () => wrapper.findAll<HTMLInputElement>('input[type="checkbox"]')

    await boxes()[2]!.setValue(true)
    expect(wrapper.props('selection')).toEqual([2])
    expect(boxes()[0]!.element.indeterminate).toBe(true)
    expect(wrapper.findAll('tbody tr')[1]!.attributes('aria-selected')).toBe('true')

    await boxes()[0]!.setValue(true)
    expect(wrapper.props('selection')).toEqual([2, 1, 3])

    await boxes()[0]!.setValue(false)
    expect(wrapper.props('selection')).toEqual([])
  })

  it('reports a row click but not a click on a control inside it', async () => {
    const wrapper = mount(DataTable, {
      props: { rows, columns, rowKey: 'id', clickable: true },
      slots: { 'cell-visits': '<template #cell-visits="{ value }"><button>{{ value }}</button></template>' },
    })

    await wrapper.findAll('tbody td')[0]!.trigger('click')
    await wrapper.find('tbody button').trigger('click')
    expect(wrapper.emitted('rowClick')).toHaveLength(1)
    expect((wrapper.emitted('rowClick')![0]![0] as Patient).id).toBe(1)
  })

  it('leaves a column without a label out of the headers and hides a label on request', () => {
    const wrapper = mount(DataTable, {
      props: { rows, rowKey: 'id', columns: [...columns, { key: 'avatar', label: '' }, { key: 'actions', label: 'Actions', hideLabel: true }, { key: 'note', label: '' }] },
      slots: { 'header-note': 'Note' },
    })
    const head = wrapper.find('thead tr')
    expect(head.findAll('th')).toHaveLength(4)
    const blank = head.find('td')
    expect(blank.attributes('data-part')).toBe('header')
    expect(blank.attributes('data-blank')).toBeDefined()
    expect(blank.text()).toBe('')
    const hidden = head.findAll('th')[2]!
    expect(hidden.find('.m-visually-hidden').text()).toBe('Actions')
    expect(head.findAll('th')[3]!.text()).toBe('Note')
  })

  it('opens a clickable row by Enter from the keyboard', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', clickable: true } })
    const row = wrapper.findAll('tbody tr')[1]!
    expect(wrapper.findAll('tbody tr').map(tr => tr.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
    await row.trigger('keydown', { key: 'Enter' })
    expect(wrapper.findAll('tbody tr').map(tr => tr.attributes('tabindex'))).toEqual(['-1', '0', '-1'])
    expect((wrapper.emitted('rowClick')![0]![0] as Patient).id).toBe(2)

    const still = mount(DataTable, { props: { rows, columns, rowKey: 'id' } })
    const plain = still.findAll('tbody tr')[0]!
    expect(plain.attributes('tabindex')).toBeUndefined()
    await plain.trigger('keydown', { key: 'Enter' })
    expect(still.emitted('rowClick')).toBeUndefined()
  })

  it('shows skeleton rows while loading and the empty slot without rows', () => {
    expect(mount(DataTable, { props: { rows: [], columns, rowKey: 'id', loading: true, loadingRows: 3 } }).findAll('[data-part="loading"]')).toHaveLength(3)
    expect(mount(DataTable, { props: { rows: [], columns, rowKey: 'id' }, slots: { empty: 'No patients yet' } }).find('[data-part="empty"]').text()).toBe('No patients yet')
  })

  it('keeps the empty slot in place while it loads again', async () => {
    const wrapper = mount(DataTable, { props: { rows: [], columns, rowKey: 'id', loading: false }, slots: { empty: 'No patients yet' } })
    const empty = wrapper.get('[data-part="empty"]').element
    await wrapper.setProps({ loading: true, rows: [] })
    expect(wrapper.findAll('[data-part="loading"]')).toHaveLength(0)
    expect(wrapper.get('[data-part="empty"]').element).toBe(empty)
  })
})

describe('DataTable in a narrow place', () => {
  const wide: Column<Patient>[] = [
    { key: 'name', label: 'Name', width: '10rem' },
    { key: 'visits', label: 'Visits', width: '80px', priority: 1 },
    { key: 'id', label: 'Card', priority: 2 },
  ]

  function sized() {
    let report: ResizeObserverCallback = () => undefined
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(run: ResizeObserverCallback) {
        report = run
      }

      unobserve() {}

      observe = vi.fn()
      disconnect = disconnect
    })
    const resize = async (width: number | null) => {
      report(width === null ? [] : [{ contentRect: { width } } as ResizeObserverEntry], {} as ResizeObserver)
      await nextTick()
    }
    return { resize, disconnect }
  }

  it('hides the columns of the highest priority first and shows them in the row details', async () => {
    const { resize, disconnect } = sized()
    const wrapper = mount(DataTable<Patient>, { props: { rows, columns: wide, rowKey: 'id', selectable: 'multiple', reorderable: true }, slots: { 'cell-visits': '<template #cell-visits="{ value }">{{ value ?? "none" }} visits</template>' } })
    const headers = () => wrapper.findAll('th').map(th => th.text()).filter(Boolean)
    await nextTick()
    expect(headers()).toEqual(['Name', 'Visits', 'Card'])
    expect(wrapper.find('[data-part="toggle"]').exists()).toBe(false)

    await resize(400)
    expect(headers()).toEqual(['Name', 'Visits'])
    await resize(null)
    expect(headers()).toEqual(['Name', 'Visits'])
    await resize(250)
    expect(headers()).toEqual(['Name'])
    expect(wrapper.find('table').attributes('style')).toContain('var(--m-table-select-width)')

    const toggle = wrapper.find('[data-part="toggle"]')
    expect(toggle.attributes()).toMatchObject({ 'aria-expanded': 'false', 'aria-label': 'Show the hidden columns' })
    await toggle.trigger('click')
    expect(wrapper.find('[data-part="toggle"]').attributes('data-open')).toBe('')
    expect(wrapper.find('[data-part="details"]').attributes('colspan')).toBe('4')
    expect(wrapper.findAll('[data-part="detail"]').map(d => d.text())).toEqual(['Visits3 visits', 'Card1'])
    expect(wrapper.emitted('rowClick')).toBeUndefined()
    await wrapper.find('[data-part="toggle"]').trigger('click')
    expect(wrapper.find('[data-part="details"]').exists()).toBe(false)

    await resize(2000)
    expect(headers()).toEqual(['Name', 'Visits', 'Card'])
    wrapper.unmount()
    expect(disconnect).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('shows an empty value in the details and counts in default rems where the root has no font size', async () => {
    const { resize } = sized()
    const real = window.getComputedStyle.bind(window)
    const style = vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => {
      const computed = real(element)
      return new Proxy(computed, { get: (target, key) => (key === 'fontSize' ? '' : Reflect.get(target, key, target)) })
    })
    const wrapper = mount(DataTable<Patient>, { props: { rows, columns: wide, rowKey: 'id' } })
    await resize(200)
    await wrapper.findAll('[data-part="toggle"]')[1]!.trigger('click')
    expect(wrapper.findAll('[data-part="detail"]').map(d => d.text())).toEqual(['Visits', 'Card2'])
    wrapper.unmount()
    style.mockRestore()
    vi.unstubAllGlobals()
  })

  it('lets the keyboard scroll a table wider than its frame', async () => {
    const { resize } = sized()
    const wrapper = mount(DataTable<Patient>, { props: { rows, columns: wide, rowKey: 'id', label: 'Patients' } })
    const root = wrapper.element as HTMLElement
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    Object.defineProperty(root, 'scrollWidth', { configurable: true, value: 900 })
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 600 })
    await resize(2000)
    expect(wrapper.attributes()).toMatchObject({ 'tabindex': '0', 'role': 'region', 'aria-label': 'Patients', 'data-scrolls': '' })
    expect(wrapper.findAll('th')).toHaveLength(3)
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('measures the frame, not the table, when only the table grows', async () => {
    let report: ResizeObserverCallback = () => undefined
    vi.stubGlobal('ResizeObserver', class {
      constructor(run: ResizeObserverCallback) {
        report = run
      }

      unobserve() {}

      observe = vi.fn()
      disconnect = vi.fn()
    })
    const wrapper = mount(DataTable<Patient>, { props: { rows, columns: wide, rowKey: 'id' } })
    report([{ target: wrapper.find('table').element, contentRect: { width: 100 } } as unknown as ResizeObserverEntry], {} as ResizeObserver)
    await nextTick()
    expect(wrapper.findAll('th')).toHaveLength(3)
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('keeps every column where the page cannot measure', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const wrapper = mount(DataTable<Patient>, { props: { rows, columns: wide, rowKey: 'id' } })
    expect(wrapper.findAll('th')).toHaveLength(3)
    vi.unstubAllGlobals()
  })
})

describe('Pagination', () => {
  it('shows the first, the last and the neighbours, and the range in the language of the app', async () => {
    const wrapper = mount(Pagination, {
      props: { 'total': 400, 'pageSize': 20, 'page': 10, 'onUpdate:page': (p: number) => wrapper.setProps({ page: p }) },
      global: { plugins: [[MomoUI, { preset: false, locale: 'ru' }]] },
    })
    const labels = () => wrapper.findAll('li').map(li => li.text()).filter(Boolean)

    expect(labels()).toEqual(['1', '…', '9', '10', '11', '…', '20'])
    expect(wrapper.find('[data-part="range"]').text()).toBe('181-200 из 400')
    expect(wrapper.find('[aria-current="page"]').text()).toBe('10')

    await wrapper.find('[data-part="next"]').trigger('click')
    expect(wrapper.props('page')).toBe(11)
  })

  it('cannot go before the first page', () => {
    const wrapper = mount(Pagination, { props: { total: 5, page: 1 } })

    expect(wrapper.find<HTMLButtonElement>('[data-part="previous"]').element.disabled).toBe(true)
    expect(wrapper.find('[data-part="range"]').text()).toBe('1-5 of 5')
  })

  it('shows the last page when the page points past the end after a filter', () => {
    const wrapper = mount(Pagination, { props: { total: 7, pageSize: 20, page: 2 } })

    expect(wrapper.find('[data-part="range"]').text()).toBe('1-7 of 7')
    expect(wrapper.find('[aria-current="page"]').text()).toBe('1')
    expect(wrapper.find<HTMLButtonElement>('[data-part="next"]').element.disabled).toBe(true)
  })

  it('isolates the range, so an RTL page does not reorder its numbers', () => {
    const wrapper = mount(Pagination, { props: { total: 132, page: 2 } })

    expect(wrapper.find('[data-part="range"] > bdi').text()).toBe('21-40 of 132')
  })
})

describe('narrow screens', () => {
  it('gives the table a minimum width from its columns, so the frame scrolls instead of cutting', () => {
    const wrapper = mount(DataTable, { props: { rows: [], rowKey: 'id', selectable: 'multiple', columns: [{ key: 'name', label: 'Name' }, { key: 'sum', label: 'Sum', width: '6rem' }, { key: 'note', label: 'Note', width: '30%' }] } })

    expect(wrapper.find('table').attributes('style')).toContain('min-width: calc(var(--m-table-select-width) + 8rem + 6rem + 8rem)')
  })
})

describe('DataTable columns', () => {
  const col = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('col').map(item => item.attributes('style') ?? '')
  const wide = async (columns: Column<{ id: number }>[], width: number, props = {}) => {
    const wrapper = mount(DataTable, { props: { rows: [{ id: 1 }], rowKey: 'id', columns, ...props } })
    vi.spyOn(wrapper.element, 'clientWidth', 'get').mockReturnValue(width)
    return wrapper
  }

  it('gives the free room to the columns that grow, by their shares', async () => {
    const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
    const wrapper = await wide([{ key: 'id', label: 'Id', width: '80px' }, { key: 'name', label: 'Name', min: '10rem', grow: 3 }, { key: 'note', label: 'Note', grow: 1 }, { key: 'sum', label: 'Sum', min: '6rem' }], 800)
    await nextTick()
    const total = '80px + 10rem + 8rem + 6rem'
    expect(col(wrapper)).toEqual(['width: 80px;', `width: calc(10rem + max(0px, 800px - (${total})) * 0.75);`, `width: calc(8rem + max(0px, 800px - (${total})) * 0.25);`, 'width: 6rem;'])
    client.mockRestore()
  })

  it('leaves the shares to the browser until the width is known', async () => {
    const wrapper = await wide([{ key: 'id', label: 'Id', width: '80px' }, { key: 'name', label: 'Name', grow: 1 }], 0)
    await nextTick()
    expect(col(wrapper)).toEqual(['width: 80px;', ''])
  })

  it('counts the smallest width of a column when it decides which one leaves', async () => {
    const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
    const columns: Column<{ id: number }>[] = [{ key: 'id', label: 'Id', min: '10rem' }, { key: 'name', label: 'Name', min: '14rem', priority: 1 }]
    const wrapper = await wide(columns, 400)
    await nextTick()
    expect(wrapper.findAll('th').map(th => th.text())).toEqual(['Id', 'Name'])
    client.mockReturnValue(380)
    const narrow = await wide(columns, 380)
    await nextTick()
    expect(narrow.findAll('th').map(th => th.text())).toEqual(['Id'])
    client.mockRestore()
  })

  it('names the whole text of a cut cell under the pointer, and only then', async () => {
    const wrapper = mount(DataTable, { props: { rows: [{ id: 1, name: 'Anahit' }], rowKey: 'id', columns: [{ key: 'name', label: 'Full name' }, { key: 'id', label: 'Id' }] }, slots: { 'cell-id': '<b title="own">1</b>' } })
    const [name, id] = wrapper.findAll<HTMLElement>('td[data-part="cell"]')
    const header = wrapper.get<HTMLElement>('th')
    const over = (target: Element) => target.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
    over(name!.element)
    expect(name!.attributes('title')).toBeUndefined()
    Object.defineProperty(name!.element, 'scrollWidth', { value: 300 })
    over(wrapper.element)
    over(name!.element)
    over(name!.element.firstElementChild!)
    expect(name!.attributes('title')).toBe('Anahit')
    Object.defineProperty(header.get('[data-part="label"]').element, 'scrollWidth', { value: 300 })
    over(header.element)
    expect(name!.attributes('title')).toBeUndefined()
    expect(header.attributes('title')).toBe('Full name')
    id!.element.title = 'given'
    Object.defineProperty(id!.element, 'scrollWidth', { value: 300 })
    over(id!.element)
    over(name!.element)
    expect(id!.attributes('title')).toBe('given')
  })
})

describe('DataTable service columns', () => {
  const widths = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('col').map(col => col.attributes('style') ?? '')

  it('keeps the handle and the expand columns at their width and gives the rest to a data column', () => {
    const percent = mount(DataTable, { props: { rows, rowKey: 'id', reorderable: true, columns: [{ key: 'name', label: 'Name', width: '40%' }, { key: 'visits', label: 'Visits', width: '8rem' }] } })
    expect(widths(percent)).toEqual(['width: var(--m-table-select-width);', '', 'width: 8rem;'])

    const fixed = mount(DataTable, { props: { rows, rowKey: 'id', reorderable: true, columns: [{ key: 'name', label: 'Name', width: '12rem' }, { key: 'visits', label: 'Visits', width: '8rem' }] } })
    expect(widths(fixed)).toEqual(['width: var(--m-table-select-width);', '', 'width: 8rem;'])

    const free = mount(DataTable, { props: { rows, rowKey: 'id', reorderable: true, columns: [{ key: 'name', label: 'Name', width: '40%' }, { key: 'visits', label: 'Visits' }] } })
    expect(widths(free)).toEqual(['width: var(--m-table-select-width);', 'width: 40%;', ''])

    const empty = mount(DataTable, { props: { rows, rowKey: 'id', reorderable: true, columns: [] } })
    expect(widths(empty)).toEqual(['width: var(--m-table-select-width);'])
  })
})

describe('DataTable selection and sorting by a hidden field', () => {
  it('sorts by a key that has no column', () => {
    const wrapper = mount(DataTable, { props: { rows, columns: [columns[0]!], rowKey: 'id', sort: { key: 'visits', direction: 'desc' } } })
    expect(names(wrapper)).toEqual(['Karen', 'Narek', 'anna'])
  })

  it('takes a row off the selection and picks one row in single mode', async () => {
    const many = mount(DataTable, { props: { 'rows': rows, columns, 'rowKey': 'id', 'selectable': 'multiple' as const, 'selection': [1, 3], 'onUpdate:selection': (s: unknown) => many.setProps({ selection: s as number[] }) } })
    await many.findAll('tbody input[type="checkbox"]')[0]!.setValue(false)
    expect(many.props('selection')).toEqual([3])

    const one = mount(DataTable, { props: { 'rows': rows, columns, 'rowKey': 'id', 'selectable': 'single' as const, 'onUpdate:selection': (s: unknown) => one.setProps({ selection: s as number[] }) } })
    await one.findAll('tbody tr')[1]!.trigger('click')
    expect(one.props('selection')).toEqual([2])
    expect(one.emitted('rowClick')).toHaveLength(1)
  })
})

describe('SelectionBar', () => {
  it('shows the count with the actions and hides without a selection', async () => {
    const wrapper = mount(SelectionBar, { props: { count: 0 }, slots: { default: '<template #default="{ count }"><button>Call {{ count }}</button></template>' } })
    expect(wrapper.find('[role="toolbar"]').exists()).toBe(false)

    await wrapper.setProps({ count: 2 })
    const bar = wrapper.find('[role="toolbar"]')
    expect(bar.classes()).toContain('m-selection-bar')
    expect(bar.attributes('aria-label')).toBe('Selected: 2')
    expect(wrapper.find('[data-part="count"]').attributes('aria-live')).toBe('polite')
    expect(wrapper.find('[data-part="actions"]').text()).toBe('Call 2')

    await wrapper.findAll('button').at(-1)!.trigger('click')
    expect(wrapper.emitted('clear')).toHaveLength(1)

    await wrapper.setProps({ count: 0 })
    expect(wrapper.find('[role="toolbar"]').exists()).toBe(false)
  })

  it('keeps the last count while it leaves and goes without a clear button', async () => {
    const wrapper = mount(SelectionBar, { props: { count: 3, clearable: false, unstyled: true } })
    expect(wrapper.find('[role="toolbar"]').classes()).not.toContain('m-selection-bar')
    expect(wrapper.find('[data-part="actions"]').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
    await wrapper.setProps({ count: 0 })
    await wrapper.setProps({ count: 1 })
    expect(wrapper.find('[data-part="count"]').text()).toBe('Selected: 1')
  })
})

describe('table edge cases', () => {
  it('walks clickable rows with arrows and leaves inner controls their own clicks', async () => {
    const wrapper = mount(DataTable, {
      attachTo: document.body,
      props: { rows, columns, rowKey: 'id', clickable: true },
      slots: { 'cell-name': '<template #cell-name="{ value }"><span role="button" tabindex="0">{{ value }}</span><span contenteditable="true">note</span><span data-row-click="ignore">x</span></template>' },
    })
    const trs = () => wrapper.findAll<HTMLElement>('tbody tr')
    trs()[0]!.element.focus()
    await trs()[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(trs()[1]!.element)
    await trs()[1]!.trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(trs()[2]!.element)
    await trs()[2]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(trs()[2]!.element)
    await trs()[2]!.trigger('keydown', { key: 'Home' })
    await trs()[0]!.trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(trs()[0]!.element)
    await trs()[0]!.trigger('keydown', { key: 'x' })
    await trs()[0]!.find('[role="button"]').trigger('keydown', { key: 'ArrowDown' })
    for (const inner of ['[role="button"]', '[contenteditable]', '[data-row-click="ignore"]']) {
      await trs()[0]!.find(inner).trigger('click')
    }
    expect(wrapper.emitted('rowClick')).toBeUndefined()
    await trs()[1]!.trigger('focus')
    expect(trs()[1]!.attributes('tabindex')).toBe('0')
    wrapper.unmount()
  })

  it('keeps empty cells together in both directions and formats each row once', async () => {
    let formatted = 0
    const counted: Column<Patient>[] = [{ key: 'visits', label: 'Visits', sortable: true, format: (row) => {
      formatted += 1
      return row.visits
    } }]
    const many = [...rows, { id: 4, name: 'Ani', visits: null }, { id: 5, name: 'Mane', visits: 7 }]
    const wrapper = mount(DataTable, { props: { rows: many, columns: counted, rowKey: 'id', sort: { key: 'visits', direction: 'asc' } } })
    const order = () => wrapper.findAll('tbody tr').map(tr => tr.text())
    expect(order()).toEqual(['3', '7', '12', '', ''])
    formatted = 0
    await wrapper.setProps({ sort: { key: 'visits', direction: 'desc' } })
    expect(order()).toEqual(['12', '7', '3', '', ''])
    expect(formatted).toBe(many.length * 3)
  })

  it('tells the number 1 from the text "1"', async () => {
    const mixed = [{ id: 1, name: 'number' }, { id: '1', name: 'text' }]
    const wrapper = mount(DataTable, { props: { rows: mixed, columns: [{ key: 'name', label: 'Name' }], rowKey: 'id', reorderable: true, selectable: 'multiple' } })
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    expect(wrapper.findAll('tbody tr').map(tr => tr.attributes('data-row'))).toEqual(['n1', 's1'])
    await wrapper.findAll('[data-part="grip"]')[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('reorder')).toEqual([[['1', 1]]])
  })

  it('sorts nothing locally while rows can be moved, and says so once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true, sort: { key: 'name', direction: 'asc' } } })
    expect(wrapper.find('[data-part="sort"]').exists()).toBe(false)
    expect(wrapper.find('th').attributes('aria-sort')).toBeUndefined()
    expect(names(wrapper)).toEqual(['Narek', 'anna', 'Karen'])
    const server = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true, sorting: 'server' } })
    expect(server.find('[data-part="sort"]').exists()).toBe(true)
    warn.mockRestore()
  })

  it('drops the draft when the rows array changes in place', async () => {
    const list = reactive([...rows])
    const wrapper = mount(DataTable, { props: { rows: list, columns, rowKey: 'id', reorderable: true } })
    await wrapper.findAll('[data-part="grip"]')[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(names(wrapper)).toEqual(['anna', 'Narek', 'Karen'])
    list.splice(0, 1)
    await nextTick()
    expect(names(wrapper)).toEqual(['anna', 'Karen'])
  })

  it('stops a drag without a reorder when the rows go away, and ignores a second pointer', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: document.body })
    const fake = () => wrapper.findAll('tbody tr').forEach((tr, i) => {
      tr.element.getBoundingClientRect = () => ({ top: i * 40, height: 40, bottom: i * 40 + 40, left: 0, right: 100, width: 100, x: 0, y: i * 40, toJSON: () => ({}) })
    })
    fake()
    await wrapper.find('[data-part="grip"][data-key="1"]').trigger('pointerdown', { button: 0, pointerId: 1 })
    window.dispatchEvent(Object.assign(new MouseEvent('pointermove', { clientY: 110 }), { pointerId: 2 }))
    window.dispatchEvent(Object.assign(new MouseEvent('pointerup'), { pointerId: 2 }))
    window.dispatchEvent(Object.assign(new MouseEvent('pointercancel'), { pointerId: 2 }))
    expect(wrapper.find('tbody tr').attributes('data-dragging')).toBeDefined()
    await wrapper.setProps({ rows: [] })
    window.dispatchEvent(Object.assign(new MouseEvent('pointermove', { clientY: 50 }), { pointerId: 1 }))
    window.dispatchEvent(Object.assign(new MouseEvent('pointerup'), { pointerId: 1 }))
    await nextTick()
    expect(wrapper.emitted('reorder')).toBeUndefined()

    await wrapper.setProps({ rows })
    fake()
    await wrapper.find('[data-part="grip"][data-key="1"]').trigger('pointerdown', { button: 0, pointerId: 1 })
    await wrapper.find('[data-part="grip"][data-key="2"]').trigger('pointerdown', { button: 0, pointerId: 3 })
    await wrapper.setProps({ rows: [rows[1]!, rows[2]!] })
    fake()
    window.dispatchEvent(Object.assign(new MouseEvent('pointermove', { clientY: 110 }), { pointerId: 1 }))
    window.dispatchEvent(Object.assign(new MouseEvent('pointerup'), { pointerId: 1 }))
    await nextTick()
    expect(wrapper.emitted('reorder')).toBeUndefined()

    await wrapper.setProps({ rows })
    fake()
    await wrapper.find('[data-part="grip"][data-key="1"]').trigger('pointerdown', { button: 0, pointerId: 1 })
    window.dispatchEvent(Object.assign(new MouseEvent('pointermove', { clientY: 110 }), { pointerId: 1 }))
    await frame()
    await wrapper.setProps({ rows: [rows[1]!, rows[2]!] })
    window.dispatchEvent(Object.assign(new MouseEvent('pointerup'), { pointerId: 1 }))
    await nextTick()
    expect(wrapper.emitted('reorder')).toBeUndefined()
    expect(names(wrapper)).toEqual(['anna', 'Karen'])
    wrapper.unmount()
  })

  it('moves a row by two presses of the handles, without holding or keys', async () => {
    const wrapper = mount(DataTable, { props: { rows, columns, rowKey: 'id', reorderable: true }, attachTo: document.body })
    const grip = (key: number) => wrapper.find(`[data-part="grip"][data-key="${key}"]`)
    await grip(1).trigger('click')
    expect(grip(1).attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('[aria-live="assertive"]').text()).toContain('Row picked')
    await grip(1).trigger('click')
    expect(grip(1).attributes('aria-pressed')).toBe('false')
    await grip(1).trigger('click')
    await grip(1).trigger('keydown', { key: 'Escape' })
    expect(grip(1).attributes('aria-pressed')).toBe('false')
    await grip(3).trigger('click')
    await grip(1).trigger('click')
    await nextTick()
    expect(wrapper.emitted('reorder')).toEqual([[[3, 1, 2]]])
    expect(wrapper.find('[aria-live="assertive"]').text()).toBe('Row moved to place 1 of 3')
    expect(document.activeElement).toBe(grip(3).element)

    wrapper.findAll('tbody tr').forEach((tr, i) => {
      tr.element.getBoundingClientRect = () => ({ top: i * 40, height: 40, bottom: i * 40 + 40, left: 0, right: 100, width: 100, x: 0, y: i * 40, toJSON: () => ({}) })
    })
    await grip(2).trigger('pointerdown', { button: 0, pointerId: 1, clientY: 100 })
    window.dispatchEvent(Object.assign(new MouseEvent('pointermove', { clientY: 20 }), { pointerId: 1 }))
    window.dispatchEvent(Object.assign(new MouseEvent('pointerup'), { pointerId: 1 }))
    await grip(2).trigger('click')
    expect(grip(2).attributes('aria-pressed')).toBe('false')
    wrapper.unmount()
  })

  it('counts open details in the row numbers of a virtual table', async () => {
    const wide: Column<Patient>[] = [{ key: 'name', label: 'Name' }, { key: 'visits', label: 'Visits', priority: 1, width: '4000px' }]
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
    const wrapper = mount(DataTable, { attachTo: document.body, props: { rows, columns: wide, rowKey: 'id', virtual: true } })
    await nextTick()
    const toggles = () => wrapper.findAll('[data-part="toggle"]')
    await toggles()[0]!.trigger('click')
    await toggles()[1]!.trigger('click')
    expect(wrapper.get('table').attributes('aria-rowcount')).toBe('6')
    expect(wrapper.findAll('tbody tr').map(tr => tr.attributes('aria-rowindex'))).toEqual(['2', '3', '4', '5', '6'])
    width.mockRestore()
    wrapper.unmount()
  })
})
