import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { Checkbox, Field, Form, Input } from '../src/index.ts'
import { rules } from '../src/index.ts'
import type { FormProblem, Rule } from '../src/index.ts'
import { firstProblem, isEmpty } from '../src/composables/form.ts'

const email: Rule = value => (String(value).includes('@') ? true : 'Write the email with @')

function booking(disabled = false) {
  const name = ref('')
  const mail = ref('')
  const agree = ref(false)
  const submitted: unknown[] = []
  const invalid: FormProblem[][] = []
  const shown = ref(true)
  const wrapper = mount(defineComponent({
    components: { MForm: Form, Field, MInput: Input, Checkbox },
    setup: () => ({ name, mail, agree, submitted, invalid, email: [email], disabled, shown }),
    template: `
      <MForm :disabled="disabled" @submit="submitted.push($event)" @invalid="invalid.push($event)">
        <Field label="Name" :value="name" required><MInput id="name" v-model="name" /></Field>
        <Field v-if="shown" label="Email" name="email" :value="mail" :rules="email"><MInput id="mail" v-model="mail" /></Field>
        <Field label="Consent" :value="agree" required><Checkbox v-model="agree">I agree</Checkbox></Field>
        <button id="send" type="submit">Send</button>
        <button id="clear" type="reset">Clear</button>
      </MForm>`,
  }), { attachTo: document.body })
  return { wrapper, name, mail, agree, submitted, invalid, shown }
}

const errors = () => [...document.querySelectorAll('[data-scope="field"][data-part="error"]')].map(el => el.textContent)

describe('Form', () => {
  it('shows nothing before the first try, then every problem in order and moves the focus to the first', async () => {
    const { wrapper, mail, submitted, invalid } = booking()
    mail.value = 'ani'
    await nextTick()
    expect(errors()).toEqual([])

    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(submitted).toEqual([])
    expect(invalid[0]).toEqual([
      { name: 'Name', message: 'Fill in this field' },
      { name: 'email', message: 'Write the email with @' },
      { name: 'Consent', message: 'Fill in this field' },
    ])
    expect(errors()).toEqual(['Fill in this field', 'Write the email with @', 'Fill in this field'])
    expect(document.activeElement?.id).toBe('name')
    expect(wrapper.find('#name').attributes('aria-invalid')).toBe('true')
    expect(wrapper.find('form').attributes('data-submitted')).toBe('')
    wrapper.unmount()
  })

  it('clears an error as soon as the value is right and sends a valid form', async () => {
    const { wrapper, name, mail, agree, submitted } = booking()
    await wrapper.find('form').trigger('submit')
    name.value = 'Ani'
    mail.value = 'ani@momo.am'
    await nextTick()
    expect(errors()).toEqual(['Fill in this field'])
    agree.value = true
    await nextTick()
    expect(errors()).toEqual([])

    await wrapper.find('form').trigger('submit')
    expect(submitted).toHaveLength(1)

    await wrapper.find('form').trigger('reset')
    name.value = ''
    await nextTick()
    expect(errors()).toEqual([])
    expect(wrapper.emitted()).toBeDefined()
    wrapper.unmount()
  })

  it('checks a field once the focus leaves it, not while moving inside it', async () => {
    const { wrapper } = booking()
    const field = wrapper.findAll('[data-scope="field"][data-part="root"]')[0]!
    const input = wrapper.find('#name').element
    field.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: input }))
    await nextTick()
    expect(errors()).toEqual([])
    field.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }))
    await nextTick()
    expect(errors()).toEqual(['Fill in this field'])
    wrapper.unmount()
  })

  it('forgets a field that leaves and skips every check while disabled', async () => {
    const one = booking()
    one.shown.value = false
    await nextTick()
    await one.wrapper.find('form').trigger('submit')
    expect(one.invalid[0]?.map(problem => problem.name)).toEqual(['Name', 'Consent'])
    one.shown.value = true
    one.mail.value = 'ani'
    await nextTick()
    await one.wrapper.find('form').trigger('submit')
    expect(one.invalid[1]?.map(problem => problem.name)).toEqual(['Name', 'email', 'Consent'])
    one.wrapper.unmount()

    const off = booking(true)
    await off.wrapper.find('form').trigger('submit')
    expect(off.submitted).toEqual([])
    expect(off.invalid).toEqual([])
    expect(off.wrapper.find('#name').attributes('disabled')).toBeDefined()
    expect(off.wrapper.find('form').attributes('aria-disabled')).toBe('true')
    const vm = off.wrapper.findComponent(Form).vm as unknown as { validate: () => FormProblem[], submit: () => void }
    expect(vm.validate()).toEqual([])
    off.wrapper.unmount()
  })

  it('submits from code and keeps an error given by the app', async () => {
    const sent: unknown[] = []
    const wrapper = mount(defineComponent({
      components: { MForm: Form, Field, MInput: Input },
      setup: () => ({ sent }),
      template: '<MForm @submit="sent.push(1)"><Field label="Code" error="Taken"><MInput /></Field></MForm>',
    }), { attachTo: document.body })
    ;(wrapper.findComponent(Form).vm as unknown as { submit: () => void }).submit()
    await flushPromises()
    expect(sent).toEqual([1])
    expect(errors()).toEqual(['Taken'])
    wrapper.unmount()
  })
})

describe('Form focus', () => {
  it('moves the focus to the control that carries the id of the field', async () => {
    const wrapper = mount(defineComponent({
      components: { MForm: Form, Field, MInput: Input },
      template: '<MForm><Field label="City" :value="\'\'" required><MInput /></Field></MForm>',
    }), { attachTo: document.body })
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.find('input').element)
    wrapper.unmount()
  })

  it('focuses the field still wrong after the page answers the invalid event, and nothing when none is left', async () => {
    const shown = ref({ city: true, street: true })
    const wrapper = mount(defineComponent({
      components: { MForm: Form, Field, MInput: Input },
      setup: () => ({ shown, hide: () => (shown.value = { ...shown.value, city: false }) }),
      template: `<MForm @invalid="hide">
        <Field v-if="shown.city" id="city" label="City" :value="''" required><MInput /></Field>
        <Field v-if="shown.street" id="street" label="Street" :value="''" required><MInput /></Field>
      </MForm>`,
    }), { attachTo: document.body })
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(document.activeElement?.id).toBe('street')

    shown.value = { city: true, street: false }
    await nextTick()
    ;(document.activeElement as HTMLElement).blur()
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.findAll('input')).toHaveLength(0)
    expect(document.activeElement).toBe(document.body)
    wrapper.unmount()
  })
})

describe('form rules', () => {
  it('treats blank values as empty and runs the rules in order', () => {
    expect([null, undefined, false, '  ', []].every(isEmpty)).toBe(true)
    expect([0, 'a', [1], true].some(isEmpty)).toBe(false)
    expect(firstProblem('', [], false, 'Fill')).toBeNull()
    expect(firstProblem('x', [() => true, () => null, () => '', () => 'Second'], true, 'Fill')).toBe('Second')
  })
})

describe('Form values', () => {
  it('reads the value of a field by its name from the values of the form', async () => {
    const state = ref({ email: '', code: '12' })
    const invalid: FormProblem[][] = []
    const wrapper = mount(defineComponent({
      components: { MForm: Form, Field, MInput: Input },
      setup: () => ({ state, invalid, mail: [rules.email('Write a real email')], code: [rules.minLength(4, 'Four digits')] }),
      template: `
        <MForm :values="state" @invalid="invalid.push($event)">
          <Field label="Email" name="email" :rules="mail" required><MInput v-model="state.email" /></Field>
          <Field label="Code" name="code" :rules="code"><MInput v-model="state.code" /></Field>
          <Field label="Note" name="note" :value="'given'"><MInput /></Field>
          <Field label="Nameless" required><MInput /></Field>
          <Field :value="false" required><MInput /></Field>
          <button id="send" type="submit">Send</button>
        </MForm>`,
    }), { attachTo: document.body })
    await wrapper.find('#send').trigger('click')
    await flushPromises()
    expect(invalid[0]!.map(p => p.message)).toEqual(['Fill in this field', 'Four digits', 'Fill in this field', 'Fill in this field'])
    expect(invalid[0]!.map(p => p.name).slice(2, 3)).toEqual(['Nameless'])
    expect(invalid[0]![3]!.name).toBe(document.querySelectorAll('[data-scope="field"] input')[4]!.id)
    state.value.email = 'ani@momo'
    state.value.code = '1234'
    await nextTick()
    expect(errors()).toEqual(['Write a real email', 'Fill in this field', 'Fill in this field'])
    wrapper.unmount()
  })
})

describe('rules', () => {
  it('checks a global or sticky pattern the same way every time and leaves the caller\'s RegExp alone', () => {
    for (const re of [/a/g, /a/y, /a/gy]) {
      re.lastIndex = 0
      const rule = rules.pattern(re, 'no a')
      expect([rule('a'), rule('a'), rule('a')]).toEqual([true, true, true])
      expect([rule('b'), rule('b')]).toEqual(['no a', 'no a'])
      expect(re.lastIndex).toBe(0)
    }
  })

  it('checks a pattern, an email, a length and a number', () => {
    expect(rules.email('bad')('ani@momo.am')).toBe(true)
    expect(rules.email('bad')('ani@momo')).toBe('bad')
    expect(rules.pattern(/^\d+$/, 'digits')('12a')).toBe('digits')
    expect(rules.minLength(3, 'short')('ab')).toBe('short')
    expect(rules.minLength(2, 'short')(['a', 'b'])).toBe(true)
    expect(rules.maxLength(2, 'long')('abc')).toBe('long')
    expect(rules.maxLength(3, 'long')(1234)).toBe('long')
    expect(rules.min(18, 'young')(17)).toBe('young')
    expect(rules.min(18, 'young')('18')).toBe(true)
    expect(rules.max(5, 'many')(6)).toBe('many')
    expect(rules.max(5, 'many')(5)).toBe(true)
  })
})
