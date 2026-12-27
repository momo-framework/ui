import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { Combobox, Field, Select, TagsInput } from '../src/index.ts'

const doctors = [
  { value: 'ani', label: 'Ani Petrosyan', group: 'Dentists' },
  { value: 'aram', label: 'Aram Hakobyan', group: 'Dentists', disabled: true },
  { value: 'lilit', label: 'Lilit Sargsyan', group: 'Cosmetologists', description: 'Free after 15:00' },
]

const tick = async () => {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 0))
}

function open(props: Record<string, unknown> = {}) {
  const wrapper = mount(Select, {
    attachTo: document.body,
    props: { 'options': doctors, 'modelValue': null, 'onUpdate:modelValue': (v: unknown) => wrapper.setProps({ modelValue: v as string }), ...props },
  })
  return wrapper
}

const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')]
const activeId = (trigger: HTMLElement) => trigger.getAttribute('aria-activedescendant')

describe('Select', () => {
  it('leaves the search box alone on a touch screen until it is tapped or a key is pressed', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({ matches: query === '(pointer: coarse)' }) as MediaQueryList)
    const wrapper = open({ searchable: true })
    const trigger = wrapper.find('button')
    trigger.element.focus()
    await trigger.trigger('click')
    await tick()
    const search = document.querySelector<HTMLInputElement>('input[type="search"]')
    expect(document.activeElement).toBe(trigger.element)
    expect(activeId(trigger.element)).toBe(options()[0]?.id)
    await trigger.trigger('keydown', { key: 'l' })
    await tick()
    expect(document.activeElement).toBe(search)
    expect(activeId(trigger.element)).toBeNull()
    wrapper.unmount()
    vi.restoreAllMocks()
  })

  it('names its window on a phone after the field and closes it with the cross', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({ matches: query.includes('40rem') }) as MediaQueryList)
    const caption = document.createElement('span')
    caption.id = 'caption'
    caption.textContent = ' Visit '
    document.body.append(caption)
    const cases: [() => ReturnType<typeof mount>, string][] = [
      [() => open({ ariaLabel: 'Doctor' }), 'Doctor'],
      [() => open({ ariaLabelledby: 'caption' }), 'Visit'],
      [() => open({ ariaLabelledby: 'missing' }), 'Select'],
      [() => open(), 'Select'],
      [() => mount(Field, { attachTo: document.body, props: { label: 'Specialist', required: true }, slots: { default: () => h(Select, { options: doctors, modelValue: null }) } }), 'Specialist'],
    ]
    for (const [render, name] of cases) {
      const wrapper = render()
      await wrapper.find('button').trigger('click')
      await tick()
      const popup = document.querySelector<HTMLElement>('.m-select-popup')!
      expect(popup.querySelector('[data-part="title"]')?.textContent).toBe(name)
      popup.querySelector<HTMLButtonElement>('[data-part="close"]')!.click()
      await tick()
      expect(wrapper.find('button').attributes('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(wrapper.find('button').element)
      wrapper.unmount()
    }
    caption.remove()
    vi.restoreAllMocks()
  })

  it('opens with the keyboard, skips disabled options and picks with Enter', async () => {
    const wrapper = open()
    const trigger = wrapper.find('button')

    await trigger.trigger('keydown', { key: 'ArrowDown' })
    await tick()
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(activeId(trigger.element)).toBe(options()[0]?.id)

    await trigger.trigger('keydown', { key: 'ArrowDown' })
    expect(activeId(trigger.element)).toBe(options()[2]?.id)

    await trigger.trigger('keydown', { key: 'Enter' })
    await tick()
    expect(wrapper.props('modelValue')).toBe('lilit')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(trigger.text()).toContain('Lilit Sargsyan')
    wrapper.unmount()
  })

  it('keeps a footer under the list that can close it without taking the focus', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: { options: doctors, modelValue: null },
      slots: { footer: ({ close }: { close: () => void }) => h('a', { href: '#doctors', onClick: close }, 'Edit the list') },
    })
    const trigger = wrapper.find('button')
    await trigger.trigger('click')
    await tick()
    const footer = document.querySelector<HTMLElement>('[data-scope="select"][data-part="footer"]')!
    expect(footer.textContent).toBe('Edit the list')
    const down = new PointerEvent('pointerdown', { bubbles: true, cancelable: true })
    footer.dispatchEvent(down)
    expect(down.defaultPrevented).toBe(true)
    footer.querySelector('a')!.click()
    await tick()
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).not.toBe(trigger.element)
    wrapper.unmount()
  })

  it('jumps to an option by its first letters', async () => {
    const wrapper = open()
    const trigger = wrapper.find('button')
    await trigger.trigger('click')
    await tick()

    await trigger.trigger('keydown', { key: 'l' })
    expect(activeId(trigger.element)).toBe(options()[2]?.id)
    wrapper.unmount()
  })

  it('shows groups and descriptions and marks the chosen option', async () => {
    const wrapper = open({ modelValue: 'ani' })
    await wrapper.find('button').trigger('click')
    await tick()

    expect([...document.querySelectorAll('[data-part="group"]')].map(g => g.textContent)).toEqual(['Dentists', 'Cosmetologists'])
    expect(options()[0]?.getAttribute('aria-selected')).toBe('true')
    expect(options()[1]?.getAttribute('aria-disabled')).toBe('true')
    expect(document.querySelector('[data-part="description"]')?.textContent).toBe('Free after 15:00')
    wrapper.unmount()
  })

  it('keeps the list as wide as its field and cuts a long description to two lines with the full text in its title', async () => {
    const long = 'Complete blood count, ferritin, vitamin B12, folate, TSH, free T4, glucose, HbA1c, creatinine, urea, ALT, AST, bilirubin, cholesterol, triglycerides, HDL, LDL, CRP, iron, transferrin, calcium, magnesium, sodium, potassium, chloride, phosphate'
    const measure = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ x: 20, y: 40, width: 240, height: 32 }))
    const wrapper = open({ options: [{ value: 'check-up', label: 'Check-up', description: long }] })
    await wrapper.find('button').trigger('click')
    await tick()

    const popup = document.querySelector<HTMLElement>('.m-select-popup')!
    expect(popup.style.width).toBe('240px')
    expect(popup.style.minWidth).toBe('')
    expect(document.querySelector('[data-part="description"]')?.getAttribute('title')).toBe(long)
    wrapper.unmount()

    const wide = open({ popupWidth: '18rem' })
    await wide.find('button').trigger('click')
    await tick()
    expect(document.querySelector<HTMLElement>('.m-select-popup')!.style.width).toBe('18rem')
    wide.unmount()
    measure.mockRestore()
  })

  it('keeps a list of values in multiple mode and stays open', async () => {
    const wrapper = open({ multiple: true, modelValue: [] })
    await wrapper.find('button').trigger('click')
    await tick()

    options()[0]?.click()
    await tick()
    options()[2]?.click()
    await tick()

    expect(wrapper.props('modelValue')).toEqual(['ani', 'lilit'])
    expect(document.querySelector('[role="listbox"]')?.getAttribute('aria-multiselectable')).toBe('true')
    wrapper.unmount()
  })

  it('filters by the search and says when nothing matches', async () => {
    const wrapper = open({ searchable: true })
    await wrapper.find('button').trigger('click')
    await tick()
    const search = document.querySelector<HTMLInputElement>('input[type="search"]')!

    search.value = 'sarg'
    search.dispatchEvent(new Event('input'))
    await tick()
    expect(options().map(o => o.textContent?.trim())).toEqual([expect.stringContaining('Lilit')])

    search.value = 'zzz'
    search.dispatchEvent(new Event('input'))
    await tick()
    expect(document.querySelector('[data-part="empty"]')?.textContent?.trim()).toBe('Nothing found')
    wrapper.unmount()
  })

  it('shows the options as they come when the search goes outside', async () => {
    const asked: string[] = []
    const wrapper = open({ searchable: true, filtering: 'server', onSearch: (q: string) => asked.push(q) })
    await wrapper.find('button').trigger('click')
    await tick()
    const search = document.querySelector<HTMLInputElement>('input[type="search"]')!

    search.value = 'zzz'
    search.dispatchEvent(new Event('input'))
    await tick()
    expect(asked).toEqual(['zzz'])
    expect(options()).toHaveLength(3)
    wrapper.unmount()
  })

  it('tells when it opens and closes, so the options can be asked for only then', async () => {
    const shown: boolean[] = []
    const wrapper = open({ 'onUpdate:open': (value: boolean) => shown.push(value) })
    const trigger = wrapper.find('button')
    await trigger.trigger('click')
    await tick()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await tick()
    expect(shown).toEqual([true, false])
    wrapper.unmount()
  })

  it('closes on Escape and gives the focus back', async () => {
    const wrapper = open()
    const trigger = wrapper.find('button')
    await trigger.trigger('click')
    await tick()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await tick()
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger.element)
    wrapper.unmount()
  })

  it('empties the value with the clear button', async () => {
    const wrapper = open({ modelValue: 'ani', clearable: true })
    await wrapper.find('[data-part="clear"]').trigger('click')

    expect(wrapper.props('modelValue')).toBeNull()
    wrapper.unmount()
  })
})

describe('Select edges', () => {
  it('closes by a click on the trigger or outside and keeps the pointer from stealing focus', async () => {
    const wrapper = open({ required: true })
    const trigger = wrapper.find('button')
    expect(trigger.attributes('aria-required')).toBe('true')
    await trigger.trigger('click')
    await tick()
    const press = new PointerEvent('pointerdown', { bubbles: true, cancelable: true })
    options()[0]!.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(true)
    await trigger.trigger('click')
    await tick()
    expect(options()).toHaveLength(0)
    await trigger.trigger('click')
    await tick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await tick()
    expect(options()).toHaveLength(0)
    wrapper.unmount()
  })

  it('has no active option when all are disabled', async () => {
    const wrapper = open({ options: [{ value: 'a', label: 'A', disabled: true }] })
    const trigger = wrapper.find('button')
    await trigger.trigger('click')
    await tick()
    await trigger.trigger('keydown', { key: 'End' })
    expect(activeId(trigger.element)).toBeNull()
    await trigger.trigger('keydown', { key: 'ArrowUp' })
    expect(activeId(trigger.element)).toBeNull()
    wrapper.unmount()
  })

  it('takes its name from the field around it', () => {
    const wrapper = mount(Field, { slots: { default: () => h(Select, { options: doctors }) } })
    expect(wrapper.find('button').attributes('aria-labelledby')).toBeUndefined()
  })

  it('jumps to the ends, types ahead and leaves with Tab', async () => {
    const wrapper = open({ invalid: true })
    const trigger = wrapper.find('button')
    expect(trigger.attributes('aria-invalid')).toBe('true')
    await trigger.trigger('keydown', { key: 'Home' })
    await trigger.trigger('keydown', { key: 'Enter' })
    await tick()
    await trigger.trigger('keydown', { key: 'End' })
    expect(activeId(trigger.element)).toBe(options()[2]?.id)
    await trigger.trigger('keydown', { key: 'Home' })
    expect(activeId(trigger.element)).toBe(options()[0]?.id)
    const start = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(start + 10_000)
    await trigger.trigger('keydown', { key: 'l' })
    expect(activeId(trigger.element)).toBe(options()[2]?.id)
    await trigger.trigger('keydown', { key: 'x' })
    expect(activeId(trigger.element)).toBe(options()[2]?.id)
    vi.spyOn(Date, 'now').mockReturnValue(start + 20_000)
    await trigger.trigger('keydown', { key: 'a' })
    expect(activeId(trigger.element)).toBe(options()[0]?.id)
    await trigger.trigger('keydown', { key: 'l', ctrlKey: true })
    expect(activeId(trigger.element)).toBe(options()[0]?.id)
    vi.restoreAllMocks()
    expect(options()[0]!.hasAttribute('data-keyed')).toBe(true)
    options()[2]!.dispatchEvent(new PointerEvent('pointermove'))
    options()[1]!.dispatchEvent(new PointerEvent('pointermove'))
    await nextTick()
    expect(document.querySelector('[data-keyed]')).toBeNull()
    expect(activeId(trigger.element)).toBe(options()[2]?.id)
    options()[1]!.click()
    await tick()
    expect(options()).toHaveLength(3)
    await trigger.trigger('keydown', { key: 'Tab' })
    await tick()
    expect(options()).toHaveLength(0)
    await trigger.trigger('keydown', { key: 'Tab' })
    await trigger.trigger('keydown', { key: 'Home' })
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    wrapper.unmount()
  })

  it('searches, keeps space for the query and says when nothing matches', async () => {
    const wrapper = open({ searchable: true })
    const trigger = wrapper.find('button')
    await trigger.trigger('click')
    await tick()
    const search = document.querySelector<HTMLInputElement>('[role="combobox"][type="search"]')!
    search.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
    search.value = 'zzz'
    search.dispatchEvent(new Event('input'))
    await tick()
    expect(document.body.textContent).toContain('Nothing found')
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'l', bubbles: true }))
    await tick()
    expect(wrapper.props('modelValue')).toBeNull()
    wrapper.unmount()

    const empty = open({ options: [] })
    await empty.find('button').trigger('click')
    await tick()
    expect(document.body.textContent).toContain('No options')
    empty.unmount()
  })

  it('takes an option off a multiple choice and clears all', async () => {
    const wrapper = open({ multiple: true, clearable: true, modelValue: ['ani', 'lilit'] })
    await wrapper.find('button').trigger('click')
    await tick()
    options()[0]!.click()
    await tick()
    expect(wrapper.props('modelValue')).toEqual(['lilit'])
    await wrapper.find('[data-part="clear"]').trigger('click')
    expect(wrapper.props('modelValue')).toEqual([])
    wrapper.unmount()
  })

  it('shows a multiple choice as chips in the order picked, takes one off with its cross or Backspace', async () => {
    const wrapper = open({ multiple: true, chips: true, modelValue: ['lilit', 'ani'] })
    const trigger = wrapper.get('[role="combobox"]')
    expect(wrapper.attributes('data-chips')).toBe('')
    expect(wrapper.findAll('[data-part="chip"]').map(chip => chip.text())).toEqual(['Lilit Sargsyan', 'Ani Petrosyan'])
    await wrapper.get('[data-part="unpick"]').trigger('click')
    expect(wrapper.props('modelValue')).toEqual(['ani'])
    expect(document.querySelector('[role="listbox"]')).toBeNull()
    await trigger.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.props('modelValue')).toEqual([])
    await trigger.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.props('modelValue')).toEqual([])
    expect(wrapper.find('[data-part="placeholder"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('keeps Backspace for the list while open, marks chips through the slot and hides the cross when disabled', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: { options: doctors, multiple: true, chips: true, modelValue: ['ani', 'lilit'] },
      slots: { chip: ({ option }: { option: { label: string } }) => option.label.toUpperCase() },
    })
    expect(wrapper.findAll('[data-part="chip"]').map(chip => chip.text())).toEqual(['ANI PETROSYAN', 'LILIT SARGSYAN'])
    const trigger = wrapper.get('[role="combobox"]')
    await trigger.trigger('click')
    await tick()
    await trigger.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wrapper.setProps({ disabled: true })
    expect(wrapper.find('[data-part="unpick"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ignores chips without multiple', () => {
    const wrapper = open({ chips: true, modelValue: 'ani' })
    expect(wrapper.attributes('data-chips')).toBeUndefined()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Ani Petrosyan')
    wrapper.unmount()
  })
})

describe('Select with options from the server', () => {
  it('keeps the active option over a new answer, falls back to the first open one and to none on an empty one', async () => {
    const long = Array.from({ length: 40 }, (_, at) => ({ value: `d${at}`, label: `Doctor ${at}` }))
    const wrapper = open({ options: long, searchable: true, filtering: 'server', onSearch: () => {} })
    const trigger = wrapper.find('button')
    await trigger.trigger('click')
    await tick()
    const search = document.querySelector<HTMLInputElement>('[role="dialog"] input, [data-part="search"]')!
    for (let i = 0; i < 5; i++) {
      search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    }
    await tick()
    const activeText = () => document.getElementById(activeId(trigger.element) ?? activeId(search) ?? '')?.textContent?.trim()
    expect(activeText()).toContain('Doctor 5')

    await wrapper.setProps({ options: [long[9]!, long[5]!, long[7]!] })
    await tick()
    expect(activeText()).toContain('Doctor 5')

    await wrapper.setProps({ options: [{ ...long[1]!, disabled: true }, long[2]!] })
    await tick()
    expect(activeText()).toContain('Doctor 2')

    await wrapper.setProps({ options: [] })
    await tick()
    expect(activeId(trigger.element) ?? activeId(search)).toBeFalsy()
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await tick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('moves the active option to the picked one when the active one is gone, and only reads a closed list', async () => {
    const long = Array.from({ length: 10 }, (_, at) => ({ value: `d${at}`, label: `Doctor ${at}` }))
    const wrapper = open({ options: long, modelValue: 'd3', searchable: true, filtering: 'server', onSearch: () => {} })
    const trigger = wrapper.find('button')
    await trigger.trigger('click')
    await tick()
    const search = document.querySelector<HTMLInputElement>('[data-part="search"]')!
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await wrapper.setProps({ options: [long[1]!, long[3]!, long[9]!] })
    await tick()
    expect(document.getElementById(activeId(search) ?? '')?.textContent).toContain('Doctor 3')
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await tick()
    await wrapper.setProps({ options: long })
    await tick()
    expect(trigger.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })

  it('draws the chips of many picked values in their order without a search per value', async () => {
    let reads = 0
    const many = Array.from({ length: 10000 }, (_, at) => {
      const option = { label: `Option ${at}` } as { value: number, label: string }
      Object.defineProperty(option, 'value', { get: () => (reads++, at), enumerable: true })
      return option
    })
    const picked = [...Array.from({ length: 1000 }, (_, at) => 9999 - at * 7), 20000]
    const wrapper = mount(Select, { props: { options: many, modelValue: picked, multiple: true, chips: true } })
    await tick()
    const chips = wrapper.findAll('[data-part="chip"]')
    expect(chips).toHaveLength(1000)
    expect(chips[0]!.text()).toContain('Option 9999')
    expect(chips[1]!.text()).toContain('Option 9992')
    expect(reads).toBeLessThan(10 * (10000 + 1000))
    wrapper.unmount()
  })
})

describe('keys of a composed word', () => {
  const composed = { key: 'Enter', isComposing: true }

  it('pick nothing in a select, a combobox or tags until the word is done', async () => {
    const select = open({ searchable: true })
    await select.find('button').trigger('click')
    await tick()
    const search = document.querySelector<HTMLInputElement>('[data-part="search"]')!
    search.dispatchEvent(new KeyboardEvent('keydown', { ...composed, bubbles: true }))
    await tick()
    expect(select.emitted('update:modelValue')).toBeUndefined()
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await tick()
    expect(select.emitted('update:modelValue')).toEqual([['ani']])
    select.unmount()

    const combobox = mount(Combobox, { attachTo: document.body, props: { options: [{ value: 1, label: 'Ani' }], query: 'an', modelValue: null } })
    const input = combobox.find('input')
    await input.trigger('focus')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', composed)
    expect(combobox.emitted('select')).toBeUndefined()
    await input.trigger('keydown', { key: 'Enter' })
    expect(combobox.emitted('select')).toHaveLength(1)
    combobox.unmount()

    const tags = mount(TagsInput, { props: { 'modelValue': [], 'onUpdate:modelValue': (v: string[]) => tags.setProps({ modelValue: v }) } })
    await tags.find('input').setValue('ani')
    await tags.find('input').trigger('keydown', composed)
    expect(tags.props('modelValue')).toEqual([])
    await tags.find('input').trigger('keydown', { key: 'Enter' })
    expect(tags.props('modelValue')).toEqual(['ani'])
  })
})
