import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { Calendar, Carousel, ColorPicker, CommandPalette, DatePicker, Field, FileUpload, Rating, TagsInput, Tree } from '../src/index.ts'
import type { PaletteCommand, TreeNode } from '../src/index.ts'
import { addDays, addMonths, clamp, dateOrder, formatNumeric, monthGrid, parseDate, today, toIso } from '../src/lib/dates.ts'
import { inlineStep, isRtl } from '../src/composables/direction.ts'
import { watchVisible } from '../src/composables/visible.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const key = (name: string, extra: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...extra })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('dates', () => {
  it('walks days and months and clamps to the range', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(clamp('2026-01-01', '2026-02-01')).toBe('2026-02-01')
    expect(clamp('2026-05-01', undefined, '2026-04-01')).toBe('2026-04-01')
    expect(clamp('2026-03-01', '2026-02-01', '2026-04-01')).toBe('2026-03-01')
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(toIso(new Date(Date.UTC(2026, 10, 10)))).toBe('2026-11-10')
    const weeks = monthGrid('2026-11-01', 1)
    expect(weeks).toHaveLength(6)
    expect(weeks[0]?.[0]).toBe('2026-10-26')
  })
})

describe('direction', () => {
  it('turns the arrows around in a right-to-left page', () => {
    const element = document.createElement('div')
    expect(isRtl(null)).toBe(false)
    expect(inlineStep(key('ArrowRight'), element)).toBe(1)
    expect(inlineStep(key('ArrowLeft'), element)).toBe(-1)
    expect(inlineStep(key('ArrowUp'), element)).toBe(0)
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ direction: 'rtl' } as CSSStyleDeclaration)
    expect(isRtl(element)).toBe(true)
    expect(inlineStep(key('ArrowRight'), element)).toBe(-1)
    expect(inlineStep(key('ArrowLeft'), element)).toBe(1)
  })
})

describe('watchVisible', () => {
  it('does nothing without a root', () => {
    const seen = vi.fn()
    watchVisible(undefined, 'li', seen)()
    expect(seen).not.toHaveBeenCalled()
  })
})

describe('Rating', () => {
  it('chooses a star, shows the hovered one and reads as an image when read-only', async () => {
    const wrapper = mount(Rating, { props: { 'modelValue': 2, 'onUpdate:modelValue': (value: number) => wrapper.setProps({ modelValue: value }) } })
    const root = wrapper.get('[role="radiogroup"]')
    expect(root.attributes('aria-label')).toBe('Rating')
    const items = wrapper.findAll('[data-part="item"]')
    expect(items.filter(item => item.attributes('data-filled') !== undefined)).toHaveLength(2)
    await items[3]!.trigger('mouseenter')
    expect(wrapper.findAll('[data-filled]')).toHaveLength(4)
    await root.trigger('mouseleave')
    await wrapper.findAll('input')[4]!.trigger('change')
    expect(wrapper.props('modelValue')).toBe(5)
    await items[3]!.trigger('mouseenter')
    await wrapper.setProps({ modelValue: 0 })
    expect(wrapper.findAll('[data-filled]')).toHaveLength(0)
    await wrapper.setProps({ modelValue: 5 })
    expect(wrapper.findAll('input')[0]!.attributes('aria-label')).toBe('1 of 5')

    await wrapper.setProps({ disabled: true, invalid: true, required: true, label: 'Doctor' })
    await items[1]!.trigger('mouseenter')
    expect(wrapper.findAll('[data-filled]')).toHaveLength(5)
    expect(root.attributes('aria-invalid')).toBe('true')
    expect(root.attributes('aria-required')).toBe('true')
    expect(root.attributes('aria-label')).toBe('Doctor')

    await wrapper.setProps({ readonly: true, max: 3, modelValue: 2 })
    const image = wrapper.get('[role="img"]')
    expect(image.attributes('aria-label')).toBe('2 of 3')
    expect(wrapper.findAll('[data-filled]')).toHaveLength(2)
  })
})

describe('TagsInput', () => {
  const host = (props: Record<string, unknown> = {}) => {
    const tags = ref<string[]>([])
    const refused: string[] = []
    const wrapper = mount(defineComponent({
      components: { TagsInput },
      setup: () => ({ tags, props, refuse: (value: string, reason: string) => refused.push(`${reason}:${value}`) }),
      template: '<TagsInput v-model="tags" v-bind="props" label="Allergies" placeholder="Add" @refuse="refuse" />',
    }), { attachTo: document.body })
    return { wrapper, tags, refused }
  }

  it('adds on Enter and comma, refuses a duplicate and removes with Backspace', async () => {
    const { wrapper, tags, refused } = host()
    const input = wrapper.get('input')
    expect(input.attributes('placeholder')).toBe('Add')
    expect(wrapper.find('ul').exists()).toBe(false)
    await input.setValue('  ')
    input.element.dispatchEvent(key('Enter'))
    expect(tags.value).toEqual([])
    await input.setValue('Penicillin')
    input.element.dispatchEvent(key('Enter'))
    await input.setValue('Latex')
    input.element.dispatchEvent(key(','))
    await input.setValue('Latex')
    input.element.dispatchEvent(key('Enter'))
    await nextTick()
    expect(tags.value).toEqual(['Penicillin', 'Latex'])
    expect(refused).toEqual(['duplicate:Latex'])
    expect(input.attributes('placeholder')).toBeUndefined()
    await input.setValue('Pol')
    input.element.dispatchEvent(key('Backspace'))
    input.element.dispatchEvent(key('a'))
    expect(tags.value).toHaveLength(2)
    await input.setValue('')
    input.element.dispatchEvent(key('Backspace'))
    await nextTick()
    expect(tags.value).toEqual(['Penicillin'])
    await wrapper.get('[data-part="remove"]').trigger('click')
    expect(tags.value).toEqual([])
    await input.setValue('Dust')
    await input.trigger('blur')
    expect(tags.value).toEqual(['Dust'])
    await wrapper.get('.m-tags-input').trigger('click')
    expect(document.activeElement).toBe(input.element)
  })

  it('splits a paste, stops at the limit and lets duplicates in when asked', async () => {
    const { wrapper, tags, refused } = host({ max: 2, unique: false, invalid: true, required: true })
    const input = wrapper.get('input')
    const paste = (text: string) => {
      const event = new Event('paste', { cancelable: true }) as ClipboardEvent
      Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
      input.element.dispatchEvent(event)
      return event
    }
    expect(paste('just one').defaultPrevented).toBe(false)
    expect(paste('Mold, Mold, Nuts').defaultPrevented).toBe(true)
    await nextTick()
    expect(tags.value).toEqual(['Mold', 'Mold'])
    expect(refused).toEqual(['limit:Nuts'])
    expect(input.attributes('disabled')).toBeUndefined()
    expect(input.attributes('readonly')).toBeDefined()
    expect(input.attributes('title')).toBe('At most 2 tags')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-required')).toBe('true')
  })

  it('takes nothing apart without a separator in the paste', async () => {
    const { wrapper } = host({ separators: ['Enter'] })
    const event = new Event('paste', { cancelable: true }) as ClipboardEvent
    Object.defineProperty(event, 'clipboardData', { value: null })
    wrapper.get('input').element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    const none = host({ separators: ['Tab'] })
    const plain = new Event('paste', { cancelable: true }) as ClipboardEvent
    Object.defineProperty(plain, 'clipboardData', { value: { getData: () => 'a\nb' } })
    none.wrapper.get('input').element.dispatchEvent(plain)
    expect(plain.defaultPrevented).toBe(false)
  })

  it('splits pasted lines, pastes over the selection and keeps what the limit refused', async () => {
    const { wrapper, tags } = host({ max: 4, separators: ['Enter'] })
    const input = wrapper.get<HTMLInputElement>('input')
    const paste = (text: string) => {
      const event = new Event('paste', { cancelable: true }) as ClipboardEvent
      Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
      input.element.dispatchEvent(event)
    }
    paste('Mold\r\nNuts\r\nDust')
    await nextTick()
    expect(tags.value).toEqual(['Mold', 'Nuts', 'Dust'])
    await input.setValue('Pollen OLD')
    input.element.setSelectionRange(7, 10)
    paste('X\nCats\nDogs')
    await nextTick()
    expect(tags.value).toEqual(['Mold', 'Nuts', 'Dust', 'Pollen X'])
    expect(input.element.value).toBe('Cats Dogs')
  })
})

describe('FileUpload', () => {
  const file = (name: string, type: string, size = 10) => new File(['x'.repeat(size)], name, { type })

  it('keeps accepted files, refuses the rest and removes one', async () => {
    const files = ref<File[]>([])
    const refused: string[] = []
    const wrapper = mount(defineComponent({
      components: { FileUpload },
      setup: () => ({ files, refuse: (f: File, reason: string) => refused.push(`${reason}:${f.name}`) }),
      template: '<FileUpload v-model="files" multiple accept=".pdf, image/*, text/plain," :max-bytes="2048" :max-files="3" @refuse="refuse" />',
    }))
    const input = wrapper.get('input')
    Object.defineProperty(input.element, 'files', { value: [file('scan.pdf', 'application/pdf'), file('photo.png', 'image/png', 1500), file('notes.txt', 'text/plain'), file('virus.exe', 'application/x-msdownload'), file('unknown', ''), file('huge.pdf', 'application/pdf', 4096), file('fourth.pdf', 'application/pdf')], configurable: true })
    await input.trigger('change')
    expect(files.value.map(f => f.name)).toEqual(['scan.pdf', 'photo.png', 'notes.txt'])
    expect(refused).toEqual(['type:virus.exe', 'type:unknown', 'size:huge.pdf', 'count:fourth.pdf'])
    expect(wrapper.findAll('[data-part="size"]').map(size => size.text())).toEqual(['10 bytes', '1.5 kB', '10 bytes'])
    expect(wrapper.get('[data-part="label"]').text()).toBe('Choose files')
    expect(wrapper.get('[data-part="hint"]').text()).toBe('or drop here')
    await wrapper.findAll('[data-part="remove"]')[1]!.trigger('click')
    expect(files.value.map(f => f.name)).toEqual(['scan.pdf', 'notes.txt'])
  })

  it('takes a drop, replaces a single file and ignores a drop while disabled', async () => {
    const wrapper = mount(FileUpload, { props: { 'label': 'Passport scan', 'hint': 'PDF up to 5 MB', 'modelValue': [], 'onUpdate:modelValue': (value: File[]) => wrapper.setProps({ modelValue: value }) } })
    const zone = wrapper.get('[data-part="zone"]')
    await zone.trigger('dragenter')
    expect(zone.attributes('data-over')).toBeDefined()
    await zone.trigger('dragover')
    await zone.trigger('dragleave')
    expect(zone.attributes('data-over')).toBeUndefined()
    const drop = (files: File[] | undefined) => zone.trigger('drop', { dataTransfer: files ? { files } : undefined })
    await drop([file('a.pdf', 'application/pdf')])
    await drop([file('b.pdf', 'application/pdf')])
    expect((wrapper.props('modelValue') ?? []).map((f: File) => f.name)).toEqual(['b.pdf'])
    await drop(undefined)
    expect((wrapper.props('modelValue') ?? []).map((f: File) => f.name)).toEqual(['b.pdf'])
    await wrapper.get('[data-part="remove"]').trigger('click')
    expect(wrapper.props('modelValue')).toEqual([])
    await wrapper.setProps({ disabled: true, invalid: true, required: true })
    await zone.trigger('dragenter')
    expect(zone.attributes('data-over')).toBeUndefined()
    await drop([file('c.pdf', 'application/pdf')])
    expect(wrapper.props('modelValue')).toEqual([])
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('input').attributes('aria-required')).toBe('true')
    expect(wrapper.get('[data-part="label"]').text()).toBe('Passport scan')
  })

  it('keeps the chosen single file when its replacement is refused or the choice is cancelled', async () => {
    const refused: string[] = []
    const wrapper = mount(FileUpload, { props: { 'accept': 'application/pdf', 'maxBytes': 2048, 'modelValue': [], 'onUpdate:modelValue': (value: File[]) => wrapper.setProps({ modelValue: value }), 'onRefuse': (f: File, reason: string) => refused.push(`${reason}:${f.name}`) } })
    const input = wrapper.get('input')
    const pick = async (files: File[]) => {
      Object.defineProperty(input.element, 'files', { value: files, configurable: true })
      await input.trigger('change')
    }
    const names = () => (wrapper.props('modelValue') ?? []).map((f: File) => f.name)
    await pick([file('scan.pdf', 'application/pdf')])
    await pick([file('notes.txt', 'text/plain')])
    expect(names()).toEqual(['scan.pdf'])
    await pick([file('huge.pdf', 'application/pdf', 4096)])
    expect(names()).toEqual(['scan.pdf'])
    await pick([])
    expect(names()).toEqual(['scan.pdf'])
    expect(refused).toEqual(['type:notes.txt', 'size:huge.pdf'])
    await wrapper.get('[data-part="remove"]').trigger('click')
    expect(names()).toEqual([])
  })

  it('writes megabytes and a large file in its unit', async () => {
    const big = file('x.bin', '', 0)
    Object.defineProperty(big, 'size', { value: 3 * 1024 ** 4 })
    const wrapper = mount(FileUpload, { props: { modelValue: [big] } })
    expect(wrapper.get('[data-part="size"]').text()).toBe('3.3 TB')
  })
})

describe('Tree', () => {
  const nodes: TreeNode[] = [
    { id: 'cardio', label: 'Cardiology', children: [{ id: 'ecg', label: 'ECG' }, { id: 'echo', label: 'Echo', disabled: true }] },
    { id: 'lab', label: 'Laboratory' },
  ]

  it('opens, selects and walks with the keyboard', async () => {
    const selected = ref<string | null>(null)
    const expanded = ref<string[]>([])
    const wrapper = mount(defineComponent({
      components: { Tree },
      setup: () => ({ nodes, selected, expanded }),
      template: '<Tree v-model:selected="selected" v-model:expanded="expanded" :nodes="nodes" label="Departments" />',
    }), { attachTo: document.body })
    const item = (id: string) => wrapper.get(`[data-node-id="${id}"]`)
    const press = async (id: string, name: string) => {
      item(id).element.dispatchEvent(key(name))
      await tick()
    }
    expect(item('cardio').attributes('tabindex')).toBe('0')
    expect(item('cardio').attributes('aria-expanded')).toBe('false')
    expect(item('lab').attributes('aria-expanded')).toBeUndefined()
    await press('cardio', 'ArrowRight')
    expect(expanded.value).toEqual(['cardio'])
    await press('cardio', 'ArrowRight')
    expect(document.activeElement).toBe(item('ecg').element)
    await press('ecg', 'ArrowRight')
    await press('ecg', 'ArrowLeft')
    expect(document.activeElement).toBe(item('cardio').element)
    await press('cardio', 'ArrowDown')
    await press('ecg', 'Enter')
    expect(selected.value).toBe('ecg')
    await press('ecg', 'ArrowUp')
    await press('cardio', 'End')
    expect(document.activeElement).toBe(item('lab').element)
    await press('lab', ' ')
    expect(selected.value).toBe('lab')
    await press('lab', 'Home')
    await press('cardio', 'ArrowLeft')
    expect(expanded.value).toEqual([])
    await press('cardio', 'ArrowLeft')
    await press('cardio', 'ArrowUp')
    await press('cardio', 'x')
    await item('cardio').get('[data-part="toggle"]').trigger('click')
    await item('echo').trigger('click')
    expect(selected.value).toBe('lab')
    await item('ecg').trigger('click')
    expect(selected.value).toBe('ecg')
    await item('lab').get('[data-part="toggle"]').trigger('click')
    expect(expanded.value).toEqual(['cardio'])
    await item('cardio').trigger('click')
    expect(selected.value).toBe('cardio')
    expect(expanded.value).toEqual([])
    await item('cardio').trigger('click')
    expect(expanded.value).toEqual(['cardio'])
  })

  it('opens a disabled branch with a click without selecting it and takes a size', async () => {
    const wrapper = mount(Tree, { props: { nodes: [{ id: 'shut', label: 'Shut', disabled: true, children: [{ id: 'inner', label: 'Inner' }] }], size: 'lg' } })
    expect(wrapper.get('[role="tree"]').attributes('data-size')).toBe('lg')
    await wrapper.get('[data-node-id="shut"]').trigger('click')
    expect(wrapper.emitted('update:expanded')).toEqual([[['shut']]])
    expect(wrapper.emitted('update:selected')).toBeUndefined()
    expect(mount(Tree, { props: { nodes } }).get('[role="tree"]').attributes('data-size')).toBe('md')
  })

  it('has no Tab stop when every node is disabled', () => {
    const wrapper = mount(Tree, { props: { nodes: [{ id: 'x', label: 'Closed', disabled: true }] } })
    expect(wrapper.get('[data-node-id="x"]').attributes('tabindex')).toBe('-1')
  })

  it('starts the Tab stop on the selected node', () => {
    const wrapper = mount(Tree, { props: { nodes, selected: 'lab' } })
    expect(wrapper.get('[data-node-id="lab"]').attributes('tabindex')).toBe('0')
    expect(wrapper.get('[data-node-id="lab"]').attributes('aria-selected')).toBe('true')
  })

  it('renders an empty tree and a custom item', () => {
    const empty = mount(Tree, { props: { nodes: [] } })
    expect(empty.findAll('[role="treeitem"]')).toHaveLength(0)
    const custom = mount(Tree, { props: { nodes }, slots: { item: '<template #item="{ node, level }">{{ level }}. {{ node.label }}</template>' } })
    expect(custom.get('[data-part="label"]').text()).toBe('1. Cardiology')
  })
})

describe('Calendar', () => {
  it('picks a day, walks the grid and keeps out of the range', async () => {
    const wrapper = mount(Calendar, {
      attachTo: document.body,
      props: { 'modelValue': '2026-11-10', 'min': '2026-11-03', 'max': '2026-12-20', 'unavailable': (date: string) => date === '2026-11-12', 'locale': 'en', 'onUpdate:modelValue': (value: string | null) => wrapper.setProps({ modelValue: value }) },
    })
    const day = (date: string) => wrapper.get(`[data-date="${date}"]`)
    const press = async (date: string, name: string, extra: KeyboardEventInit = {}) => {
      day(date).element.dispatchEvent(key(name, extra))
      await tick()
    }
    expect(wrapper.get('[data-part="title"]').text()).toBe('November 2026')
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('November 2026')
    expect(day('2026-11-10').attributes('tabindex')).toBe('0')
    expect(day('2026-11-02').attributes('aria-disabled')).toBe('true')
    await day('2026-11-02').trigger('click')
    await day('2026-11-12').trigger('click')
    expect(wrapper.props('modelValue')).toBe('2026-11-10')
    await day('2026-11-11').trigger('click')
    expect(wrapper.emitted('pick')).toEqual([['2026-11-11']])
    await press('2026-11-11', 'ArrowRight')
    await press('2026-11-12', 'ArrowLeft')
    await press('2026-11-11', 'ArrowDown')
    await press('2026-11-18', 'ArrowUp')
    await press('2026-11-11', 'End')
    await press('2026-11-15', 'Home')
    await press('2026-11-09', 'Enter')
    expect(wrapper.props('modelValue')).toBe('2026-11-09')
    await press('2026-11-09', ' ')
    await press('2026-11-09', 'q')
    await press('2026-11-09', 'PageDown')
    expect(wrapper.get('[data-part="title"]').text()).toBe('December 2026')
    await press('2026-12-09', 'PageDown', { shiftKey: true })
    expect(document.activeElement).toBe(day('2026-12-20').element)
    await press('2026-12-20', 'PageUp', { shiftKey: true })
    await press('2026-11-03', 'PageUp')
    const [previous, next] = wrapper.findAll('[data-part="nav"]')
    expect(previous!.attributes('disabled')).toBeDefined()
    await next!.trigger('click')
    expect(next!.attributes('disabled')).toBeDefined()
    await previous!.trigger('click')
    await wrapper.setProps({ modelValue: null })
    await wrapper.setProps({ modelValue: '2026-12-01', label: 'Visit day' })
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Visit day')
  })

  it('opens on today without a value and takes the language of the kit', () => {
    const wrapper = mount(Calendar)
    expect(wrapper.find(`[data-date="${today()}"]`).attributes('aria-current')).toBe('date')
    expect(wrapper.findAll('[data-part="nav"]').every(nav => nav.attributes('disabled') === undefined)).toBe(true)
  })
})

describe('Calendar views', () => {
  it('goes from the years to the months to the days for a birth date', async () => {
    const date = ref<string | null>(null)
    const wrapper = mount(defineComponent({
      components: { Calendar },
      setup: () => ({ date }),
      template: '<Calendar v-model="date" start-view="years" locale="en" min="1950-01-01" max="2026-11-14" />',
    }), { attachTo: document.body })
    const cells = () => wrapper.findAll('[data-part="cell"]')
    expect(cells()).toHaveLength(12)
    await wrapper.get('[data-direction="previous"]').trigger('click')
    await wrapper.get('[data-direction="previous"]').trigger('click')
    await wrapper.get('[data-direction="previous"]').trigger('click')
    const ninety = cells().find(c => c.text() === '1990')
    expect(ninety).toBeDefined()
    await ninety?.trigger('click')
    expect(cells().map(c => c.text())[3]).toBe('Apr')
    await cells()[3]?.trigger('click')
    await tick()
    expect(wrapper.get('[data-part="title"]').text()).toBe('April 1990')
    wrapper.get<HTMLElement>('[data-date="1990-04-12"]').element.click()
    expect(date.value).toBe('1990-04-12')
    await wrapper.get('[data-part="title"] button').trigger('click')
    expect(wrapper.get('[data-part="title"]').text()).toBe('1990')
    await wrapper.get('[data-part="title"] button').trigger('click')
    for (let page = 0; page < 3; page++) {
      await wrapper.get('[data-direction="previous"]').trigger('click')
    }
    expect(wrapper.get('[data-part="title"]').text()).toBe('1944 – 1955')
    expect(cells().find(c => c.text() === '1949')?.attributes('data-unavailable')).toBeDefined()
    expect(wrapper.get('[data-direction="previous"]').attributes('disabled')).toBeDefined()
    await cells().find(c => c.text() === '1949')?.trigger('click')
    expect(wrapper.get('[data-part="title"]').text()).toBe('1944 – 1955')
    for (let page = 0; page < 6; page++) {
      await wrapper.get('[data-direction="next"]').trigger('click')
    }
    await cells().find(c => c.text() === '2026')?.trigger('click')
    const december = cells()[11]
    expect(december?.attributes('aria-disabled')).toBe('true')
    await december?.trigger('click')
    expect(wrapper.get('[data-part="title"]').text()).toBe('2026')
    wrapper.unmount()
  })
})

describe('typed dates', () => {
  it('reads the order of each language and refuses a day that does not exist', () => {
    expect(dateOrder('ru')).toEqual(['day', 'month', 'year'])
    expect(dateOrder('en-US')).toEqual(['month', 'day', 'year'])
    expect(parseDate('12.04.1990', 'hy')).toBe('1990-04-12')
    expect(parseDate('4/12/1990', 'en-US')).toBe('1990-04-12')
    expect(parseDate('29.02.2023', 'ru')).toBeNull()
    expect(parseDate('12.04.90', 'ru')).toBeNull()
    expect(parseDate('12.04', 'ru')).toBeNull()
    expect(formatNumeric('1990-04-12', 'ru')).toBe('12.04.1990')
  })

  it('reads only digits and the separators of a date', () => {
    expect(parseDate('abc12xyz31xyz2026', 'en-US')).toBeNull()
    expect(parseDate('12/31/2026 x', 'en-US')).toBeNull()
    expect(parseDate(' 12-31-2026 ', 'en-US')).toBe('2026-12-31')
    expect(parseDate('12 31 2026', 'en-US')).toBe('2026-12-31')
    expect(parseDate('31.12.2026', 'ru')).toBe('2026-12-31')
  })

  it('reads back what each language writes', () => {
    for (const locale of ['ar-EG', 'ru', 'hy', 'en', 'th-TH', 'fa-IR', 'ko']) {
      expect(parseDate(formatNumeric('2026-12-31', locale), locale), locale).toBe('2026-12-31')
    }
    expect(formatNumeric('2026-12-31', 'th-TH')).toContain('2026')
  })

  it('keeps years below a hundred and stops at 9999', () => {
    expect(parseDate('01.03.0099', 'ru')).toBe('0099-03-01')
    expect(parseDate('29.02.0100', 'ru')).toBeNull()
    expect(parseDate('28.02.0100', 'ru')).toBe('0100-02-28')
    expect(parseDate('31.12.9999', 'ru')).toBe('9999-12-31')
    expect(parseDate('01.01.0000', 'ru')).toBeNull()
    expect(addMonths('0099-01-31', 1)).toBe('0099-02-28')
  })
})

describe('DatePicker', () => {
  it('opens the calendar, writes the picked day and clears it', async () => {
    const wrapper = mount(defineComponent({
      components: { DatePicker, Field },
      setup: () => ({ date: ref<string | null>(null) }),
      template: '<Field label="Birth date"><DatePicker v-model="date" clearable min="2026-11-01" max="2026-11-30" locale="en" /></Field>',
    }), { attachTo: document.body })
    const input = wrapper.get<HTMLInputElement>('[data-part="input"]')
    expect(input.element.value).toBe('')
    expect(input.attributes('placeholder')).toBe('11/22/2006')
    expect(wrapper.find('[data-part="clear"]').exists()).toBe(false)
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    document.querySelector<HTMLElement>('[data-date="2026-11-10"]')?.click()
    await tick()
    expect(input.element.value).toBe('11/10/2026')
    await wrapper.get('[data-part="clear"]').trigger('click')
    expect(input.element.value).toBe('')
    wrapper.unmount()
  })

  it('takes a typed date in the order of its language and refuses a wrong one', async () => {
    const date = ref<string | null>(null)
    const wrapper = mount(defineComponent({
      components: { DatePicker },
      setup: () => ({ date }),
      template: '<DatePicker v-model="date" locale="ru" max="2026-11-14" />',
    }))
    const input = wrapper.get<HTMLInputElement>('[data-part="input"]')
    await input.setValue('12 4 1990')
    await input.trigger('keydown', { key: 'Enter' })
    expect(date.value).toBe('1990-04-12')
    expect(input.element.value).toBe('12.04.1990')
    await input.setValue('31.02.1990')
    await input.trigger('blur')
    expect(date.value).toBe('1990-04-12')
    expect(wrapper.get('.m-date-picker').attributes('data-invalid')).toBeDefined()
    expect(input.attributes('aria-invalid')).toBe('true')
    await input.setValue('01.01.2030')
    await input.trigger('blur')
    expect(date.value).toBe('1990-04-12')
    await input.setValue('')
    await input.trigger('blur')
    expect(date.value).toBeNull()
    expect(input.attributes('aria-invalid')).toBeUndefined()
  })

  it('keeps the clear button away while disabled and passes the state to the input', () => {
    const wrapper = mount(DatePicker, { props: { modelValue: '2026-11-10', placeholder: 'Any day', clearable: true, disabled: true, invalid: true, required: true } })
    expect(wrapper.find('[data-part="clear"]').exists()).toBe(false)
    const input = wrapper.get('[data-part="input"]')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-required')).toBe('true')
    expect(wrapper.get('[data-part="trigger"]').attributes('disabled')).toBeDefined()
    const empty = mount(DatePicker, { props: { placeholder: 'Any day' } })
    expect(empty.get('[data-part="input"]').attributes('placeholder')).toBe('Any day')
  })

  it('takes the size of the other controls', () => {
    expect(mount(DatePicker).attributes('data-size')).toBe('md')
    expect(mount(DatePicker, { props: { size: 'lg' } }).attributes('data-size')).toBe('lg')
  })
})

describe('Carousel', () => {
  class FakeObserver {
    static last: FakeObserver | undefined
    observed: Element[] = []
    constructor(public callback: (entries: Partial<IntersectionObserverEntry>[]) => void) {
      FakeObserver.last = this
    }

    observe(element: Element) {
      this.observed.push(element)
    }

    disconnect() {
      this.observed = []
    }
  }

  const slides = ['One', 'Two', 'Three', 'Four']

  it('moves by the buttons and the dots, follows the scroll and loops when asked', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const wrapper = mount(Carousel, {
      attachTo: document.body,
      props: { 'items': slides, 'label': 'Doctors', 'perView': 2, 'index': 0, 'onUpdate:index': (value: number) => wrapper.setProps({ index: value }) },
      slots: { default: '<template #default="{ item, active }">{{ item }}{{ active ? "*" : "" }}</template>' },
    })
    const viewport = wrapper.get('[data-part="viewport"]').element
    viewport.scrollTo = vi.fn()
    const [previous, next] = wrapper.findAll('[data-part="nav"]')
    expect(previous!.attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('[data-part="dot"]')).toHaveLength(3)
    expect(wrapper.findAll('[data-part="slide"]')[1]!.attributes('aria-label')).toBe('2 of 4')
    await next!.trigger('click')
    expect(wrapper.props('index')).toBe(1)
    expect(viewport.scrollTo).toHaveBeenCalledWith({ left: 0, behavior: 'smooth' })
    FakeObserver.last!.callback([{ isIntersecting: true, intersectionRatio: 1, target: wrapper.findAll('[data-part="slide"]')[3]!.element }])
    expect(wrapper.props('index')).toBe(1)
    vi.advanceTimersByTime(500)
    FakeObserver.last!.callback([{ isIntersecting: true, intersectionRatio: 1, target: wrapper.findAll('[data-part="slide"]')[3]!.element }])
    await nextTick()
    expect(wrapper.props('index')).toBe(2)
    FakeObserver.last!.callback([{ isIntersecting: false, intersectionRatio: 0, target: wrapper.findAll('[data-part="slide"]')[0]!.element }])
    expect(next!.attributes('disabled')).toBeDefined()
    await next!.trigger('click')
    expect(wrapper.props('index')).toBe(2)
    await wrapper.findAll('[data-part="dot"]')[0]!.trigger('click')
    expect(wrapper.props('index')).toBe(0)
    await wrapper.setProps({ loop: true })
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    await previous!.trigger('click')
    expect(wrapper.props('index')).toBe(2)
    expect(viewport.scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: 'auto' })
    await next!.trigger('click')
    expect(wrapper.props('index')).toBe(0)
    await wrapper.setProps({ index: 9 })
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('works without an observer and shows no dots for one view', async () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const wrapper = mount(Carousel, { props: { items: ['Only'], label: 'Single' }, slots: { default: '<template #default="{ item }">{{ item }}</template>' } })
    expect(wrapper.find('[data-part="dots"]').exists()).toBe(false)
    const hidden = mount(Carousel, { props: { items: slides, label: 'No dots', dots: false }, slots: { default: '<template #default="{ item }">{{ item }}</template>' } })
    expect(hidden.find('[data-part="dots"]').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('ColorPicker', () => {
  it('takes a colour from the native picker, the hex field and the swatches', async () => {
    const wrapper = mount(ColorPicker, { props: { 'modelValue': '#3366ff', 'swatches': ['#F00', '#00aa55'], 'onUpdate:modelValue': (value: string) => wrapper.setProps({ modelValue: value }) } })
    const hex = wrapper.get('[data-part="hex"]')
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Color')
    await wrapper.get('[data-part="native"]').setValue('#112233')
    expect(wrapper.props('modelValue')).toBe('#112233')
    expect((hex.element as HTMLInputElement).value).toBe('#112233')
    await hex.setValue('abc')
    await hex.trigger('change')
    expect(wrapper.props('modelValue')).toBe('#aabbcc')
    await hex.setValue('nope')
    await hex.trigger('keydown', { key: 'Enter' })
    expect((hex.element as HTMLInputElement).value).toBe('#aabbcc')
    await wrapper.findAll('[data-part="swatch"]')[0]!.trigger('click')
    expect(wrapper.props('modelValue')).toBe('#ff0000')
    expect(wrapper.findAll('[data-part="swatch"]')[0]!.attributes('aria-pressed')).toBe('true')
    await wrapper.setProps({ label: 'Brand', invalid: true, required: true })
    expect(hex.attributes('aria-invalid')).toBe('true')
    expect(hex.attributes('aria-required')).toBe('true')
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Brand')
    const bare = mount(ColorPicker)
    expect(bare.find('[data-part="swatches"]').exists()).toBe(false)
    const palette = mount(ColorPicker, { props: { hex: false, swatches: ['#00aa55'] } })
    expect(palette.find('[data-part="hex"]').exists()).toBe(false)
    expect(palette.find('[data-part="swatch"]').exists()).toBe(true)
  })
})

describe('CommandPalette', () => {
  const commands: PaletteCommand[] = [
    { id: 'new', label: 'New patient', group: 'Patients', hint: 'N', keywords: ['create', 'card'] },
    { id: 'archived', label: 'Archived patients', group: 'Patients', disabled: true },
    { id: 'today', label: 'Visits today', group: 'Visits' },
    { id: 'help', label: 'Help' },
  ]

  it('stands at the top of the screen with an icon on a command and the keys under the list', async () => {
    const wrapper = mount(CommandPalette, { attachTo: document.body, props: { commands: [{ id: 'card', label: 'Card', icon: 'lucide:user' }, { id: 'plain', label: 'Plain' }], open: true } })
    await tick()
    expect(document.querySelector('[data-palette]')).not.toBeNull()
    expect(document.querySelectorAll('[data-scope="command-palette"][data-part="icon"]')).toHaveLength(1)
    const footer = document.querySelector('[data-scope="command-palette"][data-part="footer"]')!
    expect(footer.getAttribute('aria-hidden')).toBe('true')
    expect(footer.textContent).toContain('Move')
    expect(footer.textContent).toContain('Open')
    expect(footer.textContent).toContain('Close')
    wrapper.unmount()
  })

  it('walks interleaved groups in the order they stand on the screen', async () => {
    const mixed: PaletteCommand[] = [
      { id: 'a1', label: 'A one', group: 'A' },
      { id: 'b1', label: 'B one', group: 'B' },
      { id: 'a2', label: 'A two', group: 'A', disabled: true },
      { id: 'a3', label: 'A three', group: 'A' },
    ]
    const wrapper = mount(CommandPalette, { attachTo: document.body, props: { commands: mixed, open: true } })
    await tick()
    const input = document.querySelector<HTMLInputElement>('[data-part="input"]')!
    const drawn = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
    expect(drawn.map(option => option.textContent?.trim())).toEqual(['A one', 'A two', 'A three', 'B one'])
    const walked: string[] = []
    for (let i = 0; i < 4; i++) {
      walked.push(document.getElementById(input.getAttribute('aria-activedescendant')!)!.textContent!.trim())
      input.dispatchEvent(key('ArrowDown'))
      await tick()
    }
    expect(walked).toEqual(['A one', 'A three', 'B one', 'A one'])
    input.dispatchEvent(key('ArrowUp'))
    input.dispatchEvent(key('ArrowUp'))
    input.dispatchEvent(key('Enter'))
    expect(wrapper.emitted('run')).toEqual([[mixed[1]]])
    wrapper.unmount()
  })

  it('has no active command while every one is disabled, and takes the first that becomes open', async () => {
    const closed: PaletteCommand[] = [{ id: 'x', label: 'X', disabled: true }, { id: 'y', label: 'Y', disabled: true }]
    const wrapper = mount(CommandPalette, { attachTo: document.body, props: { commands: closed, open: true } })
    await tick()
    const input = document.querySelector<HTMLInputElement>('[data-part="input"]')!
    const selected = () => document.querySelectorAll('[role="option"][aria-selected="true"]').length
    expect(input.getAttribute('aria-activedescendant')).toBeNull()
    expect(selected()).toBe(0)
    for (const name of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter']) {
      input.dispatchEvent(key(name))
    }
    await tick()
    expect(selected()).toBe(0)
    expect(wrapper.emitted('run')).toBeUndefined()

    await wrapper.setProps({ commands: [closed[0]!, { id: 'z', label: 'Z' }] })
    await tick()
    expect(document.getElementById(input.getAttribute('aria-activedescendant')!)?.textContent?.trim()).toBe('Z')
    input.dispatchEvent(key('ArrowUp'))
    input.dispatchEvent(key('Enter'))
    expect(wrapper.emitted('run')).toEqual([[{ id: 'z', label: 'Z' }]])
    wrapper.unmount()
  })

  it('runs nothing on the Enter that ends typing a composed word, and one command on the next Enter', async () => {
    const wrapper = mount(CommandPalette, { attachTo: document.body, props: { commands, open: true } })
    await tick()
    const input = document.querySelector<HTMLInputElement>('[data-part="input"]')!
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    input.dispatchEvent(key('Enter', { isComposing: true }))
    input.dispatchEvent(key('Enter', { keyCode: 229 } as KeyboardEventInit))
    input.dispatchEvent(new CompositionEvent('compositionend'))
    expect(wrapper.emitted('run')).toBeUndefined()
    input.dispatchEvent(key('Enter'))
    expect(wrapper.emitted('run')).toHaveLength(1)
    wrapper.unmount()
  })

  it('filters, walks past disabled commands and runs one', async () => {
    const wrapper = mount(CommandPalette, { attachTo: document.body, props: { 'commands': commands, 'open': true, 'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }) } })
    await tick()
    const input = document.querySelector<HTMLInputElement>('[data-part="input"]')!
    const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')]
    const active = () => options().find(option => option.getAttribute('aria-selected') === 'true')?.textContent?.trim()
    const press = async (name: string) => {
      input.dispatchEvent(key(name))
      await tick()
    }
    expect(input.placeholder).toBe('Type a command or search')
    expect(document.querySelectorAll('[data-part="hint"][data-heading]')).toHaveLength(2)
    expect(active()).toContain('New patient')
    await press('ArrowDown')
    expect(active()).toBe('Visits today')
    await press('ArrowUp')
    await press('End')
    expect(active()).toBe('Help')
    await press('Home')
    await press('x')
    options()[1]!.dispatchEvent(new MouseEvent('mousemove'))
    options()[2]!.dispatchEvent(new MouseEvent('mousemove'))
    await tick()
    expect(active()).toBe('Visits today')
    options()[1]!.click()
    input.value = 'create'
    input.dispatchEvent(new Event('input'))
    await tick()
    expect(options()).toHaveLength(1)
    await press('Enter')
    expect(wrapper.emitted('run')).toEqual([[commands[0]]])
    expect(wrapper.props('open')).toBe(false)
    await wrapper.setProps({ open: true })
    await tick()
    document.dispatchEvent(key('Escape'))
    await tick()
    expect(wrapper.props('open')).toBe(false)
    wrapper.unmount()
  })

  it('opens with Ctrl or Cmd and K, shows nothing found and skips a fully disabled list', async () => {
    const wrapper = mount(CommandPalette, { attachTo: document.body, props: { 'commands': [{ id: 'a', label: 'Archived', disabled: true }], 'placeholder': 'Go to', 'open': false, 'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }) } })
    window.dispatchEvent(key('k'))
    window.dispatchEvent(key('j', { ctrlKey: true }))
    expect(wrapper.props('open')).toBe(false)
    window.dispatchEvent(key('K', { metaKey: true }))
    await tick()
    expect(wrapper.props('open')).toBe(true)
    const input = document.querySelector<HTMLInputElement>('[data-part="input"]')!
    expect(input.placeholder).toBe('Go to')
    input.dispatchEvent(key('ArrowDown'))
    input.dispatchEvent(key('Home'))
    input.dispatchEvent(key('End'))
    input.dispatchEvent(key('Enter'))
    document.querySelector<HTMLElement>('[role="option"]')!.click()
    input.value = 'zzz'
    input.dispatchEvent(new Event('input'))
    await tick()
    expect(document.querySelector('[data-part="empty"]')?.textContent).toBe('Nothing found')
    input.dispatchEvent(key('ArrowDown'))
    expect(input.getAttribute('aria-activedescendant')).toBeNull()
    window.dispatchEvent(key('k', { ctrlKey: true }))
    await tick()
    expect(wrapper.props('open')).toBe(false)
    expect(wrapper.emitted('run')).toBeUndefined()
    wrapper.unmount()
    const off = mount(CommandPalette, { props: { commands, shortcut: false } })
    window.dispatchEvent(key('k', { ctrlKey: true }))
    expect(off.emitted('update:open')).toBeUndefined()
    off.unmount()
  })

  it('leaves the search to the server when search is bound and waits for it quietly', async () => {
    const searched: string[] = []
    const wrapper = mount(CommandPalette, { attachTo: document.body, props: {
      'commands': [],
      'query': '',
      'loading': true,
      'shortcut': false as const,
      'filtering': 'server' as const,
      'open': false,
      'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
      'onUpdate:query': (value: string) => wrapper.setProps({ query: value }),
      'onSearch': (value: string) => searched.push(value),
    } })
    await wrapper.setProps({ open: true })
    await tick()
    expect(searched).toEqual([''])
    expect(document.querySelector('[data-part="spinner"]')).not.toBeNull()
    expect(document.querySelector('[role="listbox"]')?.getAttribute('aria-busy')).toBe('true')
    expect(document.querySelector('[data-part="empty"]')).toBeNull()
    const input = document.querySelector<HTMLInputElement>('[data-part="input"]')!
    input.value = 'zzz'
    input.dispatchEvent(new Event('input'))
    await tick()
    expect(searched).toEqual(['', 'zzz'])
    await wrapper.setProps({ loading: false, commands: [{ id: 'x', label: 'Anna', group: 'People', disabled: true }, { id: 'y', label: 'Aram', group: 'People', description: '091 204 118' }] })
    await tick()
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(2)
    expect(document.querySelector('[data-part="description"]')?.textContent).toBe('091 204 118')
    expect(input.getAttribute('aria-activedescendant')).toMatch(/-option-1$/)
    input.dispatchEvent(key('Enter'))
    expect(wrapper.emitted('run')).toEqual([[{ id: 'y', label: 'Aram', group: 'People', description: '091 204 118' }]])
    await tick()
    expect(wrapper.props('open')).toBe(false)
    await wrapper.setProps({ open: true })
    await tick()
    expect(searched).toEqual(['', 'zzz', ''])
    wrapper.unmount()
  })
})

describe('Calendar months and years', () => {
  const calendar = (props: Record<string, unknown>) => mount(Calendar, { attachTo: document.body, props: { 'onUpdate:modelValue': () => {}, ...props } })

  it('keeps the day inside a shorter month and a year without 29 February', async () => {
    const january = calendar({ modelValue: '2026-01-31' })
    await january.get('[data-part="title"] button').trigger('click')
    await january.findAll('[data-part="cell"]')[1]!.trigger('click')
    await flushPromises()
    expect(january.get('[tabindex="0"][data-date]').attributes('data-date')).toBe('2026-02-28')
    expect(document.activeElement).toBe(january.get('[data-date="2026-02-28"]').element)
    january.unmount()

    const leap = calendar({ modelValue: '2024-02-29' })
    await leap.get('[data-part="title"] button').trigger('click')
    await leap.get('[data-part="title"] button').trigger('click')
    await leap.findAll('[data-part="cell"]').find(cell => cell.text() === '2025')!.trigger('click')
    await leap.findAll('[data-part="cell"]')[1]!.trigger('click')
    await flushPromises()
    expect(leap.get('[tabindex="0"][data-date]').attributes('data-date')).toBe('2025-02-28')
    await leap.get('[data-part="title"] button').trigger('click')
    await leap.get('[data-part="title"] button').trigger('click')
    await leap.get('[data-part="cells"]').trigger('keydown', { key: 'ArrowRight' })
    leap.unmount()
  })

  it('builds four formatters for a month of days and asks about each day once', () => {
    const real = Intl.DateTimeFormat
    let built = 0
    vi.stubGlobal('Intl', { ...Intl, DateTimeFormat: function (...args: ConstructorParameters<typeof Intl.DateTimeFormat>) {
      built += 1
      return new real(...args)
    } })
    const asked: string[] = []
    const wrapper = mount(Calendar, { props: { modelValue: '2026-01-31', locale: 'fr-CA', unavailable: (date: string) => {
      asked.push(date)
      return false
    } } })
    vi.unstubAllGlobals()
    expect(built).toBeLessThanOrEqual(4)
    expect(asked).toHaveLength(42)
    wrapper.unmount()
  })

  it('follows a start set from outside and moved limits', async () => {
    const wrapper = calendar({ range: { from: null, to: null } })
    await wrapper.setProps({ range: { from: '2030-07-04', to: null } })
    expect(wrapper.get('[tabindex="0"][data-date]').attributes('data-date')).toBe('2030-07-04')
    await wrapper.setProps({ min: '2030-08-10' })
    expect(wrapper.get('[tabindex="0"][data-date]').attributes('data-date')).toBe('2030-08-10')
    await wrapper.setProps({ range: { from: null, to: null } })
    wrapper.unmount()
  })

  it('moves the mark of today after midnight and on return to the tab', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date(2026, 2, 12, 23, 59, 30))
    const wrapper = calendar({ modelValue: '2026-03-12' })
    expect(wrapper.get('[aria-current="date"]').attributes('data-date')).toBe('2026-03-12')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(wrapper.get('[aria-current="date"]').attributes('data-date')).toBe('2026-03-13')
    vi.setSystemTime(new Date(2026, 2, 14, 10))
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()
    expect(wrapper.get('[aria-current="date"]').attributes('data-date')).toBe('2026-03-14')
    expect(wrapper.props('modelValue')).toBe('2026-03-12')
    wrapper.unmount()
    vi.useRealTimers()
  })
})
