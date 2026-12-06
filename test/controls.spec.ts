import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { Button, Checkbox, DatePicker, Field as MField, Input as MInput, RadioGroup, Select as MSelect, Switch } from '../src/index.ts'

describe('Button', () => {
  it('shows a spinner, stays its width and blocks clicks while loading', async () => {
    const wrapper = mount(Button, { props: { loading: true }, slots: { default: 'Save' } })
    const button = wrapper.find('button')

    expect(button.attributes()).toMatchObject({ 'type': 'button', 'aria-busy': 'true', 'data-variant': 'solid', 'data-tone': 'primary' })
    expect(button.element.disabled).toBe(true)
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
  })

  it('renders as a link that cannot be followed while disabled', async () => {
    const onClick = vi.fn()
    const wrapper = mount(Button, { props: { as: 'a', disabled: true }, attrs: { href: '/patients', onClick }, slots: { default: 'Patients' } })
    const link = wrapper.find('a')
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.element.dispatchEvent(event)

    expect(link.attributes('aria-disabled')).toBe('true')
    expect(link.attributes('type')).toBeUndefined()
    expect(event.defaultPrevented).toBe(true)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('Field', () => {
  it('passes its size to every control inside, an own size still wins', () => {
    const App = defineComponent({
      components: { Checkbox, DatePicker, MField, MInput, MSelect, RadioGroup },
      setup: () => ({ options: [{ value: 'a', label: 'A' }] }),
      template: `<div>
        <MField label="Name" size="lg"><MInput /></MField>
        <MField label="Born" size="lg"><DatePicker /></MField>
        <MField label="Sex" size="lg"><RadioGroup :options="options" /></MField>
        <MField label="Agree" size="lg"><Checkbox label="Yes" /></MField>
        <MField label="Pick" size="lg"><MSelect :options="options" /></MField>
        <MField label="Own" size="lg"><MInput size="sm" /></MField>
        <MField label="Plain"><MInput /></MField>
      </div>`,
    })
    const sizes = mount(App).findAll('.m-field > [data-part="control"] > *').map(control => control.attributes('data-size'))
    expect(sizes).toEqual(['lg', 'lg', 'lg', 'lg', 'lg', 'sm', 'md'])
  })

  it('ties the label, the hint and the error to the control', async () => {
    const App = defineComponent({
      components: { MField, MInput },
      setup: () => ({ error: ref<string | null>(null), phone: ref('') }),
      template: '<MField label="Phone" hint="With the country code" :error="error" required><MInput v-model="phone" /></MField>',
    })
    const wrapper = mount(App)
    const input = wrapper.find('input')
    const id = input.attributes('id')

    expect(wrapper.find('label').attributes('for')).toBe(id)
    expect(input.attributes('aria-describedby')).toBe(`${id}-hint`)
    expect(input.element.required).toBe(true)

    ;(wrapper.vm as unknown as { error: string }).error = 'Phone needs 8 digits after +374'
    await nextTick()

    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe(`${id}-error`)
    expect(wrapper.find(`#${id}-error`).text()).toBe('Phone needs 8 digits after +374')
  })

  it('passes attributes to the input and class to the frame', () => {
    const wrapper = mount(MInput, { attrs: { class: 'wide', placeholder: 'Name', autocomplete: 'name' } })

    expect(wrapper.classes()).toContain('wide')
    expect(wrapper.find('input').attributes()).toMatchObject({ placeholder: 'Name', autocomplete: 'name' })
    expect(wrapper.find('input').classes()).not.toContain('wide')
  })
})

describe('Checkbox and Switch', () => {
  it('adds and removes its value in an array model', async () => {
    const wrapper = mount(Checkbox, { props: { 'modelValue': ['sms'], 'value': 'email', 'onUpdate:modelValue': (v: unknown) => wrapper.setProps({ modelValue: v as string[] }) } })

    await wrapper.find('input').setValue(true)
    expect(wrapper.props('modelValue')).toEqual(['sms', 'email'])

    await wrapper.find('input').setValue(false)
    expect(wrapper.props('modelValue')).toEqual(['sms'])
  })

  it('is a switch for screen readers and toggles on click', async () => {
    const wrapper = mount(Switch, { props: { 'modelValue': false, 'onUpdate:modelValue': (v: boolean) => wrapper.setProps({ modelValue: v }) } })
    const track = wrapper.find('[role="switch"]')

    await track.trigger('click')
    expect(track.attributes('aria-checked')).toBe('true')
  })

  it('takes the size, the error and the required mark of its field', () => {
    const wrapper = mount({
      components: { MField, Switch },
      template: `<MField label="Reminders" error="Turn reminders on" size="lg" required><Switch /></MField>`,
    })
    const root = wrapper.find('.m-switch')
    const track = wrapper.find('[role="switch"]')

    expect(root.attributes('data-size')).toBe('lg')
    expect(root.attributes()).toHaveProperty('data-invalid')
    expect(track.attributes('aria-invalid')).toBe('true')
    expect(track.attributes('aria-required')).toBe('true')
    expect(track.attributes('aria-describedby')).toMatch(/-error$/)
  })

  it('stays plain outside a field', () => {
    const track = mount(Switch, { props: { size: 'sm' } }).find('[role="switch"]')

    expect(track.attributes('aria-invalid')).toBeUndefined()
    expect(track.attributes('aria-required')).toBeUndefined()
    expect(mount(Switch, { props: { size: 'sm' } }).attributes('data-size')).toBe('sm')
  })
})

describe('direction', () => {
  it('keeps a phone with its prefix left to right on an RTL page', () => {
    const tel = mount(MInput, { props: { type: 'tel' } })
    const text = mount(MInput, { props: { type: 'text' } })

    expect(tel.find('.m-input').attributes('dir')).toBe('ltr')
    expect(text.find('.m-input').attributes('dir')).toBeUndefined()
  })
})
