import { flushPromises, mount } from '@vue/test-utils'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, effectScope, h, nextTick, ref } from 'vue'
import { Accordion, Button, Combobox, ICON, DataTable, DateRangePicker, defineColumns, defineDefaults, Field, Form, Input, Select, SelectionBar, TimeRangePicker, useSelection, useSubmit, useUploads } from '../src/index.ts'
import type { Component } from 'vue'
import type { Upload } from '../src/index.ts'
import UseKit from './types/UseKit.vue'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const vueFiles = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? vueFiles(join(folder, entry.name)) : entry.name.endsWith('.vue') ? [join(folder, entry.name)] : []))
const sources = vueFiles('src/components').map(file => readFileSync(file, 'utf8'))

describe('types of the options follow the components', () => {
  it('names every scope of `pt` with the parts of its component', () => {
    const listed = Object.fromEntries([...readFileSync('src/parts.ts', 'utf8').matchAll(/^ {2}'?([\w-]+)'?: (.+)$/gm)].map(([, scope, parts]) => [scope, parts]))
    const real = Object.fromEntries(sources.flatMap((code) => {
      const scope = /usePart\('([\w-]+)'/.exec(code)?.[1]
      return scope ? [[scope, /pt\?: PassThrough<([^>]+)>/.exec(code)?.[1]]] : []
    }))
    expect(listed).toEqual(real)
  })

  it('names every component with defaults and each prop that takes one', () => {
    const code = readFileSync('src/state/default-props.ts', 'utf8')
    const listed = [...code.slice(code.indexOf('interface DefaultProps')).matchAll(/^ {2}(\w+): (.+)$/gm)].map(([, name, shape = '']) => [name, shape === 'Sized' ? ['size'] : [...shape.matchAll(/'(\w+)'(?= \||>)|(\w+)\?:/g)].flatMap(([, picked, own]) => (shape.startsWith('Pick') ? picked ?? [] : own ?? [])).sort()])
    const real = sources.flatMap((text) => {
      const [, name, fallback = ''] = /const ui = useDefaults\('(\w+)', props, \{(.*?)\}[,)]/.exec(text) ?? []
      const used = [...text.matchAll(/\bui\.(?:value\.)?(\w+)/g)].map(match => match[1] as string)
      return name ? [[name, [...new Set([...used, ...[...fallback.matchAll(/(\w+):/g)].map(match => match[1] as string)])].sort()]] : []
    })
    expect(Object.fromEntries(listed)).toEqual(Object.fromEntries(real))
  })

  it('draws the page the types are checked on', () => {
    expect(mount(UseKit).attributes('data-parts')).toBe('2')
    expect(defineDefaults({ Button: { size: 'sm' } })).toEqual({ Button: { size: 'sm' } })
  })
})

describe('records as options', () => {
  const countries = [{ code: 'AM', name: 'Armenia', description: 'Yerevan' }, { code: 'GE', name: 'Georgia', disabled: true }, { code: 'FR', name: null, group: 'Europe' }]

  it('reads the value and the label by their keys and gives the record to the slots', async () => {
    const picked = vi.fn()
    const wrapper = mount(Select as never, {
      props: { 'options': countries, 'valueKey': 'code', 'labelKey': 'name', 'modelValue': 'AM', 'onUpdate:modelValue': picked } as never,
      slots: { value: '<template #value="{ selected }">{{ selected[0].code }}</template>' },
      attachTo: document.body,
    })
    expect(wrapper.get('[data-part="value"]').text()).toBe('AM')
    await wrapper.get('[role="combobox"]').trigger('click')
    const drawn = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
    expect(drawn.map(option => option.textContent?.trim())).toEqual(['Armenia Yerevan', 'Georgia', ''])
    expect(drawn[1]!.getAttribute('aria-disabled')).toBe('true')
    expect(document.querySelector('[data-part="group"]')?.textContent).toBe('Europe')
    drawn[2]!.click()
    expect(picked).toHaveBeenCalledWith('FR')
    wrapper.unmount()
  })

  it('takes records in Combobox, also from its source', async () => {
    vi.useFakeTimers()
    const chosen = vi.fn()
    const wrapper = mount(Combobox as never, { props: { options: [], source: () => Promise.resolve(countries), valueKey: 'code', labelKey: 'name', onSelect: chosen } as never, attachTo: document.body })
    await wrapper.get('input').setValue('ar')
    await vi.advanceTimersByTimeAsync(250)
    vi.useRealTimers()
    await flushPromises()
    document.querySelector<HTMLElement>('[role="option"]')!.click()
    expect(chosen).toHaveBeenCalledWith(countries[0])
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['AM'])
    wrapper.unmount()
  })

  it('opens one or several sections of an Accordion', async () => {
    const items = [{ value: 'a', title: 'A' }, { value: 'b', title: 'B' }]
    const one = mount(Accordion as never, { props: { items } as never })
    await one.findAll('[data-part="trigger"]')[0]!.trigger('click')
    expect(one.emitted('update:modelValue')?.at(-1)).toEqual(['a'])
    await one.findAll('[data-part="trigger"]')[0]!.trigger('click')
    expect(one.emitted('update:modelValue')?.at(-1)).toEqual([null])
    const several = mount(Accordion as never, { props: { items, multiple: true } as never })
    await several.findAll('[data-part="trigger"]')[0]!.trigger('click')
    await several.findAll('[data-part="trigger"]')[1]!.trigger('click')
    expect(several.emitted('update:modelValue')?.at(-1)).toEqual([['a', 'b']])
    await several.findAll('[data-part="trigger"]')[0]!.trigger('click')
    expect(several.emitted('update:modelValue')?.at(-1)).toEqual([['b']])
  })
})

describe('Button with an icon of its props', () => {
  it('draws it, lets the slot win and becomes square without a text', () => {
    const icon = defineComponent({ render: () => h('i', { class: 'own' }) })
    const both = mount(Button, { props: { icon: ICON.check, trailingIcon: icon }, slots: { default: 'Save' } })
    expect(both.find('[data-part="leading"] svg').exists()).toBe(true)
    expect(both.find('[data-part="trailing"] .own').exists()).toBe(true)
    expect(both.attributes('data-square')).toBeUndefined()
    const slot = mount(Button, { props: { icon: ICON.check }, slots: { default: 'Save', leading: '<b />' } })
    expect(slot.find('[data-part="leading"] svg').exists()).toBe(false)
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(mount(Button, { props: { icon }, attrs: { 'aria-label': 'Save' } }).attributes('data-square')).toBe('')
    expect(warned).not.toHaveBeenCalled()
    mount(Button, { props: { trailingIcon: icon } })
    expect(String(warned.mock.calls[0]?.[0])).toContain('needs `aria-label`')
  })
})

describe('Form that binds its fields', () => {
  it('writes a new object with each change and keeps two changes of one moment', async () => {
    const values = ref({ email: 'a@b.am', name: 'Ani' })
    const first = values.value
    const wrapper = mount(defineComponent({
      components: { MForm: Form, MField: Field, MInput: Input },
      setup: () => ({ values }),
      template: `
        <MForm v-model:values="values" #="{ field }">
          <MField v-bind="field('email')" label="Email" #="{ control }"><MInput v-bind="control" /></MField>
          <MField name="name" label="Name" #="{ control }"><MInput v-bind="control" /></MField>
        </MForm>`,
    }))
    const [email, name] = wrapper.findAll('input')
    expect([email!.element.value, name!.element.value]).toEqual(['a@b.am', 'Ani'])
    void email!.setValue('c@d.am')
    void name!.setValue('Lilit')
    await nextTick()
    expect(values.value).toEqual({ email: 'c@d.am', name: 'Lilit' })
    expect(first).toEqual({ email: 'a@b.am', name: 'Ani' })
    await email!.setValue('e@f.am')
    expect(values.value.email).toBe('e@f.am')
  })

  it('tells the change of a field that stands alone', async () => {
    const wrapper = mount(Field as never, { props: { value: 'a' } as never, slots: { default: (props: { control: object }) => h(Input, props.control) } as never })
    await wrapper.get('input').setValue('b')
    expect(wrapper.emitted('update:value')).toEqual([['b']])
  })
})

describe('useSubmit', () => {
  it('sends once at a time, keeps the error and repeats the last try', async () => {
    const answers: { resolve: () => void, reject: (error: Error) => void }[] = []
    const send = vi.fn<(name: string) => Promise<void>>(() => new Promise((resolve, reject) => answers.push({ resolve, reject })))
    const { pending, error, message, submit, retry, forget } = effectScope().run(() => useSubmit(send))!
    expect(await retry()).toBe(false)
    const first = submit('one')
    expect(pending.value).toBe(true)
    expect(await submit('two')).toBe(false)
    answers[0]!.reject(new Error('offline'))
    expect(await first).toBe(false)
    expect([pending.value, (error.value as Error).message, message.value]).toEqual([false, 'offline', 'Could not send. Try again.'])
    const second = retry()
    expect(message.value).toBeNull()
    answers[1]!.resolve()
    expect(await second).toBe(true)
    expect(send.mock.calls).toEqual([['one'], ['one']])
    expect(error.value).toBeUndefined()

    const own = effectScope().run(() => useSubmit(() => Promise.reject(new Error('422')), { message: failure => `Code ${(failure as Error).message}` }))!
    await own.submit()
    expect(own.message.value).toBe('Code 422')
    own.forget()
    expect(own.message.value).toBeNull()
    forget()
  })
})

describe('one object for a range', () => {
  it('changes once per choice and once on a clear', async () => {
    const wrapper = mount(DateRangePicker, { props: { 'range': { from: '2026-11-09', to: '2026-11-13' }, 'clearable': true, 'onUpdate:range': (range: unknown) => wrapper.setProps({ range: range as null }) } })
    const [from, to] = wrapper.findAll('input')
    expect([from!.element.value, to!.element.value]).toEqual(['11/09/2026', '11/13/2026'])
    await to!.setValue('11/20/2026')
    await to!.trigger('blur')
    await wrapper.get('[data-part="clear"]').trigger('click')
    expect(wrapper.emitted('update:range')).toEqual([[{ from: '2026-11-09', to: '2026-11-20' }], [null]])
    await from!.trigger('blur')
    expect(wrapper.emitted('update:range')).toHaveLength(2)
    expect([from!.element.value, to!.element.value]).toEqual(['', ''])
  })

  it('works for a range of time', async () => {
    const wrapper = mount(TimeRangePicker, { props: { 'range': { from: 540, to: 600 }, 'onUpdate:range': (range: unknown) => wrapper.setProps({ range: range as null }) } })
    const [from] = wrapper.findAll('input')
    await from!.setValue('9:30 AM')
    await from!.trigger('blur')
    expect(wrapper.emitted('update:range')).toEqual([[{ from: 570, to: 600 }]])
  })
})

describe('the choice of a whole result', () => {
  it('keeps the exceptions through a change of the page and counts them', async () => {
    const page = (from: number) => [from, from + 1].map(id => ({ id, name: `Patient ${id}` }))
    const Page = defineComponent({
      components: { DataTable: DataTable as Component, SelectionBar },
      setup: () => ({ ...useSelection<number>(() => 40), rows: ref(page(1)), columns: defineColumns<{ id: number, name: string }>([{ key: 'name', label: 'Name' }]) }),
      template: '<div><SelectionBar :count="count" :total="40" @all="chooseAll" @clear="clear" /><DataTable v-model:selection="selection" v-model:except="except" :rows="rows" :columns="columns" row-key="id" selectable="multiple" /></div>',
    })
    const wrapper = mount(Page)
    const vm = wrapper.vm as unknown as { rows: object[], count: number, request: object }
    const boxes = () => wrapper.findAll<HTMLInputElement>('input[type="checkbox"]')
    const checked = () => boxes().map(box => box.element.checked)

    await boxes()[1]!.setValue(true)
    expect(vm.request).toEqual({ only: [1] })
    await wrapper.get('[data-part="all"]').trigger('click')
    expect(vm.count).toBe(40)
    expect(checked()).toEqual([true, true, true])
    expect(wrapper.find('[data-part="all"]').exists()).toBe(false)

    await boxes()[2]!.setValue(false)
    expect(vm.count).toBe(39)
    vm.rows = page(3)
    await nextTick()
    expect(checked()).toEqual([true, true, true])
    await boxes()[0]!.setValue(false)
    expect(vm.request).toEqual({ except: [2, 3, 4] })
    await boxes()[1]!.setValue(true)
    expect(vm.count).toBe(38)
    vm.rows = page(1)
    await nextTick()
    expect(checked()).toEqual([false, true, false])

    await wrapper.findAll('[data-scope="selection-bar"] button, .m-selection-bar button').at(-1)!.trigger('click')
    expect(vm.count).toBe(0)
    expect(vm.request).toEqual({ only: [] })
  })
})

describe('useUploads', () => {
  it('sends a few at once, stops one without the others and sends it again', async () => {
    const calls: { file: File, signal: AbortSignal, progress: (percent: number) => void, resolve: (id: string) => void, reject: (error: Error) => void }[] = []
    const scope = effectScope()
    const { uploads, busy, add, cancel, retry, remove } = scope.run(() => useUploads((file, tools) => new Promise<string>((resolve, reject) => calls.push({ file, ...tools, resolve, reject })), { parallel: 2 }))!
    const states = () => uploads.value.map(({ state }) => state)
    const at = (index: number) => uploads.value[index] as Upload<string>
    add(['a', 'b', 'c'].map(name => new File([name], name)))
    expect(states()).toEqual(['sending', 'sending', 'waiting'])
    calls[0]!.progress(140)
    expect(at(0).progress).toBe(100)
    calls[0]!.progress(30)

    cancel(at(0))
    expect(calls[0]!.signal.aborted).toBe(true)
    expect(calls[1]!.signal.aborted).toBe(false)
    expect(states()).toEqual(['canceled', 'sending', 'sending'])
    calls[0]!.progress(90)
    calls[0]!.resolve('late')
    await flushPromises()
    expect([at(0).state, at(0).progress]).toEqual(['canceled', 30])

    calls[1]!.reject(new Error('offline'))
    calls[2]!.resolve('c-id')
    await flushPromises()
    expect(states()).toEqual(['canceled', 'failed', 'done'])
    expect([at(2).result, (at(1).error as Error).message, busy.value]).toEqual(['c-id', 'offline', false])
    cancel(at(2))
    retry(at(2))
    expect(at(2).state).toBe('done')

    retry(at(1))
    expect(calls[3]!.file.name).toBe('b')
    remove(at(1))
    expect(calls[3]!.signal.aborted).toBe(true)
    calls[3]!.reject(new Error('aborted'))
    await flushPromises()
    expect(states()).toEqual(['canceled', 'done'])
    retry(at(0))
    scope.stop()
    expect(calls[4]!.signal.aborted).toBe(true)

    const single = effectScope().run(() => useUploads(() => Promise.resolve(1)))!
    single.add([new File(['x'], 'x')])
    await flushPromises()
    expect(single.uploads.value[0]!.progress).toBe(100)
  })
})
