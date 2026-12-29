import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { Field, PasswordInput } from '../src/index.ts'

describe('PasswordInput', () => {
  it('hides the password and shows it by the eye', async () => {
    const wrapper = mount(PasswordInput, { props: { modelValue: 'secret' }, attrs: { name: 'password', class: 'own' }, attachTo: document.body })
    const input = () => wrapper.find('input')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['m-password-input', 'own']))
    expect(input().attributes('type')).toBe('password')
    expect(input().attributes('name')).toBe('password')
    expect(input().attributes('autocomplete')).toBe('current-password')
    const eye = wrapper.find('[data-part="toggle"]')
    expect(eye.attributes('aria-label')).toBe('Show password')
    expect(eye.attributes('aria-pressed')).toBe('false')
    await eye.trigger('click')
    expect(input().attributes('type')).toBe('text')
    expect(eye.attributes('aria-label')).toBe('Hide password')
    expect(eye.attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('[data-part="details"]').exists()).toBe(false)
    wrapper.vm.focus()
    expect(document.activeElement).toBe(input().element)
    wrapper.unmount()
  })

  it('warns about Caps Lock until the field loses focus', async () => {
    const wrapper = mount(PasswordInput)
    const input = wrapper.find('input')
    await input.trigger('keydown', { key: 'A', modifierState: {} })
    input.element.dispatchEvent(Object.assign(new KeyboardEvent('keyup', { key: 'A' }), { getModifierState: (key: string) => key === 'CapsLock' }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-part="caps"]').text()).toBe('Caps Lock is on')
    expect(wrapper.find('[data-part="caps"]').attributes('role')).toBe('status')
    await input.trigger('blur')
    expect(wrapper.find('[data-part="caps"]').exists()).toBe(false)
  })

  it('ignores the plain event a browser sends while it fills the password in', async () => {
    const errors: unknown[] = []
    const wrapper = mount(PasswordInput, { global: { config: { errorHandler: error => errors.push(error) } } })
    wrapper.find('input').element.dispatchEvent(new Event('keydown'))
    await wrapper.vm.$nextTick()
    expect(errors).toEqual([])
    expect(wrapper.find('[data-part="caps"]').exists()).toBe(false)
  })

  it('fills the meter and ticks the rules as the password grows', async () => {
    const wrapper = mount(PasswordInput, { props: { 'modelValue': '', 'meter': true, 'rules': true, 'autocomplete': 'new-password', 'onUpdate:modelValue': (value: string) => wrapper.setProps({ modelValue: value }) } })
    expect(wrapper.find('[data-part="details"]').exists()).toBe(false)
    await wrapper.find('input').setValue('abc1')
    expect(wrapper.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('25')
    expect(wrapper.find('[data-scope="progress"][data-part="label"]').text()).toBe('Strength: weak')
    const met = () => wrapper.findAll('[data-part="rule"]').map(rule => rule.attributes('data-met') !== undefined)
    expect(met()).toEqual([false, false, true, false])
    expect(wrapper.findAll('[data-part="rule"]')[0]!.text()).toBe('At least 12 characters, not yet')
    await wrapper.find('input').setValue('Ереван-2026-ok')
    expect(met()).toEqual([true, true, true, true])
    expect(wrapper.find('[data-scope="progress"][data-part="label"]').text()).toBe('Strength: strong')
    expect(wrapper.find('[data-part="rules"]').attributes('aria-label')).toBe('Password rules')
    expect(wrapper.findAll('[data-part="rule"]')[3]!.text()).toBe('A symbol like ! or #, done')
  })

  it('checks rules of the app and a meter without a list', async () => {
    const rules = [{ label: 'Not the name of the clinic', test: (value: string) => !/smile/i.test(value) }]
    const own = mount(PasswordInput, { props: { modelValue: 'smile', rules } })
    expect(own.find('[role="progressbar"]').exists()).toBe(false)
    expect(own.find('[data-part="rule"]').text()).toBe('Not the name of the clinic, not yet')
    const bare = mount(PasswordInput, { props: { modelValue: 'x', meter: true, rules: [] } })
    expect(bare.find('[data-part="rules"]').exists()).toBe(true)
    expect(bare.find('[data-scope="progress"][data-part="label"]').text()).toBe('Strength: too weak')
    const short = mount(PasswordInput, { props: { modelValue: 'xY1!', meter: true, minLength: 1 } })
    expect(short.find('[data-part="rules"]').exists()).toBe(false)
    expect(short.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('100')
  })

  it('follows the field around it and turns the eye off when disabled', () => {
    const wrapper = mount(defineComponent({
      components: { Field, PasswordInput },
      template: '<Field label="Password" error="Wrong password" disabled><PasswordInput model-value="x"><template #leading>*</template></PasswordInput></Field>',
    }))
    const input = wrapper.find('input')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-part="toggle"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-scope="input"][data-part="leading"]').text()).toBe('*')
    expect(document.getElementById(input.attributes('aria-describedby')!)).toBeNull()
  })
})
