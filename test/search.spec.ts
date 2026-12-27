import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { Combobox } from '../src/index.ts'
import type { SelectOption } from '../src/index.ts'

const people: SelectOption<number>[] = [{ value: 1, label: 'Ani' }, { value: 2, label: 'Aram', disabled: true }, { value: 3, label: 'Armen' }]

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

const combobox = (props: Record<string, unknown> = {}) => {
  const wrapper = mount(Combobox<number>, {
    attachTo: document.body,
    props: {
      'options': people,
      'modelValue': null,
      'query': '',
      'debounce': 0,
      'onUpdate:modelValue': (value: number | null) => wrapper.setProps({ modelValue: value }),
      'onUpdate:query': (value: string) => wrapper.setProps({ query: value }),
      ...props,
    },
  })
  const input = wrapper.get('input')
  return { wrapper, input }
}

describe('Combobox choice', () => {
  it('forgets the chosen record once the text no longer matches it', async () => {
    const { wrapper, input } = combobox()
    await input.setValue('a')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.props('modelValue')).toBe(1)
    expect(wrapper.props('query')).toBe('Ani')
    await input.setValue('Anik')
    expect(wrapper.props('modelValue')).toBeNull()
    expect(wrapper.props('query')).toBe('Anik')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.props('modelValue')).toBeNull()
    const loose = combobox({ strict: false })
    await loose.input.setValue('a')
    await loose.input.trigger('keydown', { key: 'ArrowDown' })
    await loose.input.trigger('keydown', { key: 'Enter' })
    await loose.input.setValue('Anik')
    expect(loose.wrapper.props('modelValue')).toBe(1)
  })

  it('drops its text when the form takes the choice back, and finds the next record', async () => {
    const { wrapper, input } = combobox()
    await input.setValue('a')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.props('query')).toBe('Ani')
    await wrapper.setProps({ modelValue: null })
    await nextTick()
    expect(wrapper.props('query')).toBe('')
    expect(input.attributes('aria-expanded')).toBe('false')
    await input.setValue('ar')
    expect(wrapper.props('query')).toBe('ar')
    expect(input.attributes('aria-expanded')).toBe('true')
  })

  it('keeps no active option and takes no Enter for a query shorter than minLength', async () => {
    const { wrapper, input } = combobox({ minLength: 3 })
    await input.setValue('ar')
    await wrapper.setProps({ options: [...people] })
    expect(input.attributes('aria-activedescendant')).toBeUndefined()
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.props('modelValue')).toBeNull()
  })

  it('asks its source once per query, drops a late answer and tries again after a failure', async () => {
    vi.useFakeTimers()
    const answers: { query: string, signal: AbortSignal, resolve: (list: SelectOption<number>[]) => void, reject: (error: Error) => void }[] = []
    const source = (query: string, signal: AbortSignal) => new Promise<SelectOption<number>[]>((resolve, reject) => answers.push({ query, signal, resolve, reject }))
    const { wrapper, input } = combobox({ source, options: [] })
    await input.setValue('мо')
    vi.advanceTimersByTime(1)
    await input.setValue('момо')
    expect(answers[0]!.signal.aborted).toBe(true)
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(input.attributes('aria-busy')).toBe('true')
    answers[0]!.resolve([{ value: 9, label: 'Late' }])
    answers[1]!.resolve([{ value: 7, label: 'Momo' }])
    await flushPromises()
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(1)
    expect(document.querySelector('[role="option"]')!.textContent).toContain('Momo')

    await input.setValue('mom')
    vi.advanceTimersByTime(1)
    answers[2]!.reject(new Error('offline'))
    await flushPromises()
    expect(document.body.textContent).toContain('Search failed')
    vi.useRealTimers()
    ;(document.querySelector('[data-part="retry"]') as HTMLElement).click()
    expect(answers[3]!.query).toBe('mom')
    await input.trigger('keydown', { key: 'Tab' })
    await nextTick()
    expect(answers[3]!.signal.aborted).toBe(true)
    answers[3]!.reject(new Error('late'))
    await flushPromises()
    wrapper.unmount()
  })
})

describe('what a Combobox tells a screen reader', () => {
  it('says that nothing is found, that the query is short or that the search failed, and nothing about a list', async () => {
    const { wrapper, input } = combobox({ minLength: 2 })
    const said = () => wrapper.get('[aria-live="polite"]').text()
    expect(said()).toBe('')
    await input.setValue('a')
    expect(said()).toBe('Type at least 2 characters')
    await input.setValue('an')
    expect(said()).toBe('')
    await wrapper.setProps({ options: [], loading: true })
    expect(said()).toBe('')
    await wrapper.setProps({ loading: false })
    expect(said()).toBe('Nothing found')
    await input.trigger('keydown', { key: 'Tab' })
    expect(said()).toBe('')

    vi.useFakeTimers()
    const broken = combobox({ options: [], source: () => Promise.reject(new Error('offline')) })
    await broken.input.setValue('an')
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(broken.wrapper.get('[aria-live="polite"]').text()).toBe('Search failed')
  })

  it('says that nothing is found only when the source has found nothing', async () => {
    vi.useFakeTimers()
    const { input } = combobox({ options: [], source: (query: string) => Promise.resolve(query === 'an' ? [{ value: 1, label: 'Boris' }] : []) })
    const empty = () => document.querySelector('[data-scope="combobox"][data-part="empty"]')?.textContent?.trim()
    await input.setValue('an')
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(1)
    expect(empty()).toBeUndefined()

    await input.setValue('zz')
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(empty()).toBe('Nothing found')
  })
})

describe('local search with a search listener', () => {
  it('still filters the list in Select and CommandPalette and finds words without accents', async () => {
    const { CommandPalette, Select } = await import('../src/index.ts')
    const heard: string[] = []
    const select = mount(Select<string>, { attachTo: document.body, props: { options: [{ value: 'c', label: 'Café' }, { value: 't', label: 'Tea' }], searchable: true, onSearch: (q: string) => heard.push(q) } })
    await select.find('button').trigger('click')
    await nextTick()
    const field = document.querySelector<HTMLInputElement>('input[type="search"]')!
    field.value = 'cafe'
    field.dispatchEvent(new Event('input'))
    await nextTick()
    expect(heard).toEqual(['cafe'])
    expect([...document.querySelectorAll('[role="option"]')].map(o => o.textContent?.trim())).toEqual(['Café'])
    select.unmount()

    const palette = mount(CommandPalette, { attachTo: document.body, props: { commands: [{ id: 'a', label: 'Éditer' }, { id: 'b', label: 'Run' }], open: true, query: 'edit', shortcut: false, onSearch: (q: string) => heard.push(q) } })
    await nextTick()
    expect([...document.querySelectorAll('[role="option"]')].map(o => o.textContent?.trim())).toEqual(['Éditer'])
    palette.unmount()
  })
})

describe('Select chips from the keyboard', () => {
  it('walks the chips with the arrows, removes the current one and tells what happened', async () => {
    const { Select } = await import('../src/index.ts')
    const options = [{ value: 'a', label: 'Ani' }, { value: 'b', label: 'Aram' }, { value: 'c', label: 'Armen' }]
    const wrapper = mount(Select<string, object, never, true>, {
      attachTo: document.body,
      props: { 'options': options, 'multiple': true, 'chips': true, 'modelValue': ['a', 'b', 'c'], 'onUpdate:modelValue': (value: string[]): unknown => wrapper.setProps({ modelValue: value }) },
    })
    const trigger = wrapper.get('[role="combobox"]')
    expect(document.getElementById(trigger.attributes('aria-describedby')!)!.textContent).toContain('Left arrow')
    const current = () => wrapper.findAll('[data-part="chip"]').findIndex(chip => chip.attributes('data-current') !== undefined)
    const live = () => wrapper.get('[aria-live]').text()
    await trigger.trigger('keydown', { key: 'ArrowRight' })
    expect(current()).toBe(-1)
    await trigger.trigger('keydown', { key: 'ArrowLeft' })
    expect([current(), live()]).toEqual([2, 'Armen, 3 of 3. Delete removes it'])
    await trigger.trigger('keydown', { key: 'ArrowLeft' })
    await trigger.trigger('keydown', { key: 'ArrowLeft' })
    await trigger.trigger('keydown', { key: 'ArrowLeft' })
    expect(current()).toBe(0)
    await trigger.trigger('keydown', { key: 'ArrowRight' })
    await trigger.trigger('keydown', { key: 'Delete' })
    expect(wrapper.props('modelValue')).toEqual(['a', 'c'])
    expect([current(), live()]).toEqual([1, 'Aram removed'])
    await trigger.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.props('modelValue')).toEqual(['a'])
    expect(current()).toBe(0)
    await trigger.trigger('keydown', { key: 'ArrowRight' })
    expect(current()).toBe(-1)
    await trigger.trigger('keydown', { key: 'ArrowLeft' })
    await trigger.trigger('blur')
    expect(current()).toBe(-1)
    await trigger.trigger('keydown', { key: 'ArrowLeft' })
    await trigger.trigger('keydown', { key: 'x' })
    expect(current()).toBe(-1)
    await trigger.trigger('keydown', { key: 'Delete' })
    expect(wrapper.props('modelValue')).toEqual([])
    wrapper.unmount()
  })
})

describe('Select active option', () => {
  it('opens on the picked option after a search, skips a disabled picked one and keeps the model on Enter', async () => {
    const { Select } = await import('../src/index.ts')
    const options = [{ value: 'a', label: 'Ani' }, { value: 'b', label: 'Aram' }, { value: 'c', label: 'Armen' }]
    const wrapper = mount(Select<string>, {
      attachTo: document.body,
      props: { 'options': options, 'searchable': true, 'modelValue': null, 'onUpdate:modelValue': (value: string | null): unknown => wrapper.setProps({ modelValue: value }) },
    })
    const trigger = wrapper.get('[role="combobox"]')
    await trigger.trigger('click')
    await nextTick()
    const field = () => document.querySelector<HTMLInputElement>('input[type="search"]')!
    field().value = 'arm'
    field().dispatchEvent(new Event('input'))
    await nextTick()
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    await nextTick()
    expect(wrapper.props('modelValue')).toBe('c')
    await trigger.trigger('click')
    await nextTick()
    expect(field().getAttribute('aria-activedescendant')).toMatch(/-2$/)
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    await nextTick()
    expect(wrapper.props('modelValue')).toBe('c')

    await wrapper.setProps({ options: [{ value: 'a', label: 'Ani' }, { value: 'b', label: 'Aram' }, { value: 'c', label: 'Armen', disabled: true }] })
    await trigger.trigger('click')
    await nextTick()
    expect(field().getAttribute('aria-activedescendant')).toMatch(/-0$/)
    wrapper.unmount()
  })
})

describe('Select local search over new options', () => {
  it('keeps the active option found by text after the options are replaced, and Home finds none when all are off', async () => {
    const { Select } = await import('../src/index.ts')
    const first = [{ value: 'a', label: 'Ani', description: 'cardio' }, { value: 'b', label: 'Aram' }]
    const wrapper = mount(Select<string>, { attachTo: document.body, props: { options: first, searchable: true } })
    await wrapper.get('[role="combobox"]').trigger('click')
    await nextTick()
    const field = document.querySelector<HTMLInputElement>('input[type="search"]')!
    field.value = 'ar'
    field.dispatchEvent(new Event('input'))
    await nextTick()
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
    await nextTick()
    expect(field.getAttribute('aria-activedescendant')).toMatch(/-1$/)
    await wrapper.setProps({ options: [{ value: 'c', label: 'Arev' }, ...first.map(o => ({ ...o }))] })
    expect(field.getAttribute('aria-activedescendant')).toMatch(/-2$/)
    wrapper.unmount()

    const off = mount(Select<string>, { attachTo: document.body, props: { options: [{ value: 'a', label: 'Ani', disabled: true }] } })
    const trigger = off.get('[role="combobox"]')
    await trigger.trigger('click')
    await trigger.trigger('keydown', { key: 'End' })
    await trigger.trigger('keydown', { key: 'Home' })
    expect(trigger.attributes('aria-activedescendant')).toBeUndefined()
    off.unmount()
  })
})

describe('CommandPalette window', () => {
  it('draws a window of 10 000 commands and pages through them', async () => {
    const { CommandPalette } = await import('../src/index.ts')
    const commands = Array.from({ length: 10_000 }, (_, at) => ({ id: `c${at}`, label: `Command ${at}`, group: at < 5 ? 'First' : 'Rest', disabled: at === 20 }))
    const wrapper = mount(CommandPalette, { attachTo: document.body, props: { commands, open: true, shortcut: false, virtual: true } })
    await nextTick()
    await nextTick()
    const options = document.querySelectorAll('[role="option"]')
    expect(options.length).toBeLessThan(100)
    expect(options[0]!.getAttribute('aria-setsize')).toBe('10000')
    const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!
    const press = async (key: string) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      await nextTick()
      await nextTick()
    }
    const current = () => input.getAttribute('aria-activedescendant')?.split('-').at(-1)
    await press('PageDown')
    expect(current()).toBe('10')
    await press('PageDown')
    expect(current()).toBe('21')
    await press('PageDown')
    expect(current()).toBe('31')
    await press('PageUp')
    expect(current()).toBe('21')
    await press('PageUp')
    expect(current()).toBe('11')
    await press('End')
    await press('PageDown')
    expect(current()).toBe('9999')
    expect(document.getElementById(input.getAttribute('aria-activedescendant')!)).not.toBeNull()
    await press('Home')
    await press('PageUp')
    expect(current()).toBe('0')
    const ran: string[] = []
    await wrapper.setProps({ commands: [{ id: 'x', label: 'Ex', icon: 'lucide:check', hint: 'X', description: 'Does x' }, { id: 'y', label: 'Why', disabled: true }], onRun: (command: { id: string }) => ran.push(command.id) })
    await nextTick()
    const [ex, why] = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
    why!.dispatchEvent(new MouseEvent('mousemove'))
    ex!.dispatchEvent(new MouseEvent('mousemove'))
    ex!.click()
    expect(ran).toEqual(['x'])
    expect(ex!.textContent).toContain('Does x')
    await wrapper.setProps({ open: true, query: 'nothing' })
    await nextTick()
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0)
    wrapper.unmount()
  })
})

describe('NavList keys', () => {
  it('keeps the open section of two items with the same label after a translation', async () => {
    const { NavList } = await import('../src/index.ts')
    const items = (word: string) => [
      { label: word, children: [{ label: 'Profile', href: '/a/profile' }] },
      { label: word, children: [{ label: 'Billing', href: '/b/billing' }] },
      { id: 'help', label: 'Help', href: '/help' },
      { label: 'Docs', href: '/docs' },
      { label: 'Docs', href: '/docs' },
    ]
    const wrapper = mount(NavList, { props: { items: items('Settings'), orientation: 'vertical' } })
    const branches = () => wrapper.findAll('button[aria-expanded]')
    await branches()[1]!.trigger('click')
    expect(branches().map(button => button.attributes('aria-expanded'))).toEqual(['false', 'true'])
    await wrapper.setProps({ items: items('Настройки') })
    expect(branches().map(button => button.attributes('aria-expanded'))).toEqual(['false', 'true'])
    expect(wrapper.text()).toContain('Billing')
    expect(wrapper.text()).not.toContain('Profile')
    wrapper.unmount()
  })
})
