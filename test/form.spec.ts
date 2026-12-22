import { flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import type { Component } from 'vue'
import { Checkbox, DateRangePicker, Field, Form, Input, PinInput, RadioGroup, Rating, Switch } from '../src/index.ts'
import { canFocus, focusable } from '../src/composables/focus.ts'
import { rules } from '../src/rules.ts'
import type { FormProblem } from '../src/index.ts'
import type { Rule } from '../src/rules.ts'
import { firstProblem, isEmpty } from '../src/lib/rules.ts'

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
    const vm = (off.wrapper.findComponent(Form as Component) as unknown as VueWrapper).vm as unknown as { validate: () => FormProblem[], submit: () => void }
    expect(vm.validate()).toEqual([])
    off.wrapper.unmount()
  })

  it('holds the form on an error given by the app until the value changes', async () => {
    const sent: unknown[] = []
    const code = ref('mo')
    const wrapper = mount(defineComponent({
      components: { MForm: Form, Field, MInput: Input },
      setup: () => ({ sent, code }),
      template: '<MForm @submit="sent.push(1)"><Field label="Code" error="Taken" :value="code"><MInput v-model="code" /></Field></MForm>',
    }), { attachTo: document.body })
    const form = (wrapper.findComponent(Form as Component) as unknown as VueWrapper).vm as unknown as { submit: () => void, validate: () => FormProblem[] }
    form.submit()
    await flushPromises()
    expect(sent).toEqual([])
    expect(errors()).toEqual(['Taken'])
    expect(form.validate()).toEqual([{ name: 'Code', message: 'Taken' }])
    code.value = 'momo'
    await nextTick()
    expect(errors()).toEqual([])
    form.submit()
    await flushPromises()
    expect(sent).toEqual([1])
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
    expect([null, undefined, '  ', []].every(isEmpty)).toBe(true)
    expect([0, 'a', [1], true, false].some(isEmpty)).toBe(false)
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
          <Field :value="''" required><MInput /></Field>
          <button id="send" type="submit">Send</button>
        </MForm>`,
    }), { attachTo: document.body })
    await wrapper.find('#send').trigger('click')
    await flushPromises()
    expect(invalid[0]!.map(p => p.message)).toEqual(['Fill in this field', 'Four digits', 'Fill in this field', 'Fill in this field'])
    expect(invalid[0]!.map(p => p.name).slice(2, 3)).toEqual(['Nameless'])
    expect(invalid[0]![3]!.name).toBe(document.querySelectorAll('[data-scope="field"] input')[5]!.id)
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

describe('Form answers', () => {
  const send = async (template: string, state: Record<string, unknown>) => {
    const sent: unknown[] = []
    const invalid: FormProblem[][] = []
    const wrapper = mount(defineComponent({
      components: { MForm: Form, Field, Checkbox, MSwitch: Switch, RadioGroup, Rating, PinInput, DateRangePicker },
      setup: () => ({ state: ref(state), sent, invalid, answers: [{ label: 'Yes', value: true }, { label: 'No', value: false }] }),
      template: `<MForm :values="state" @submit="sent.push(1)" @invalid="invalid.push($event)">${template}</MForm>`,
    }), { attachTo: document.body })
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    return { wrapper, sent, invalid }
  }

  it('takes no for an answer and asks for an unchecked consent', async () => {
    const answer = await send('<Field label="Smoker" name="smoker" required><RadioGroup v-model="state.smoker" :options="answers" /></Field>', { smoker: false })
    expect(answer.sent).toEqual([1])
    answer.wrapper.unmount()
    const consent = await send('<Field label="Terms" name="terms" required><Checkbox v-model="state.terms" label="Agree" /></Field><Field label="News" name="news" required><MSwitch v-model="state.news" /></Field>', { terms: false, news: false })
    expect(consent.invalid[0]!.map(problem => problem.name)).toEqual(['terms', 'news'])
    consent.wrapper.unmount()
  })

  it('asks for a rating that was not given', async () => {
    const { wrapper, invalid, sent } = await send('<Field label="How was it?" name="score" required><Rating v-model="state.score" /></Field>', { score: 0 })
    expect(sent).toEqual([])
    expect(invalid[0]!.map(problem => problem.message)).toEqual(['Fill in this field'])
    const group = wrapper.get('[role="radiogroup"]')
    expect(group.attributes('aria-label')).toBeUndefined()
    expect(group.attributes('aria-labelledby')).toBe(wrapper.get('label').attributes('id'))
    wrapper.unmount()
  })

  it('moves the focus to the first cell of a code and to the wrong end of a range', async () => {
    const pin = await send('<Field label="Code" name="code" required><PinInput v-model="state.code" /></Field>', { code: '' })
    expect(document.activeElement).toBe(pin.wrapper.findAll('input')[0]!.element)
    pin.wrapper.unmount()
    const range = await send('<Field label="Stay" required :value="state.from"><DateRangePicker v-model:from="state.from" v-model:to="state.to" /></Field>', { from: '2026-05-10', to: '2026-05-01' })
    expect(range.sent).toEqual([])
    expect(range.invalid[0]!.map(problem => problem.message)).toEqual(['The end comes before the start'])
    const to = range.wrapper.findAll('input')[1]
    expect(document.activeElement).toBe(to!.element)
    expect(to!.attributes('aria-invalid')).toBe('true')
    await to!.setValue('nonsense')
    await range.wrapper.get('form').trigger('reset')
    expect(to!.element.value).toBe('05/01/2026')
    range.wrapper.unmount()
  })

  it('keeps the wrong text of one end while the other one is fixed', async () => {
    const from = ref<string | null>('2026-05-01')
    const to = ref<string | null>('2026-05-10')
    const wrapper = mount(DateRangePicker, { props: { 'from': from.value, 'to': to.value, 'onUpdate:from': (value: string | null) => wrapper.setProps({ from: value }) } })
    const [start, end] = wrapper.findAll('input')
    await end!.setValue('later')
    await end!.trigger('blur')
    await start!.setValue('5/2/2026')
    await start!.trigger('blur')
    expect(wrapper.props('from')).toBe('2026-05-02')
    expect(end!.element.value).toBe('later')
    expect(end!.attributes('aria-invalid')).toBe('true')
    expect(wrapper.emitted('validity')).toEqual([[false]])
  })

  it('reads the hint of a slot and keeps it with the error', async () => {
    const wrapper = mount(defineComponent({
      components: { Field },
      data: () => ({ error: '' }),
      template: '<Field label="Name" :error="error"><template #hint>As in the passport</template><input /></Field>',
    }))
    const field = wrapper.findComponent(Field)
    const hint = () => wrapper.get('[data-part="hint"]')
    expect(field.vm.$el.querySelector('[data-part="hint"]').id).toBe(hint().attributes('id'))
    await wrapper.setData({ error: 'Wrong' })
    expect(hint().attributes('hidden')).toBeDefined()
    expect(hint().text()).toBe('As in the passport')
  })
})

describe('reachable controls', () => {
  it('skips what Tab never reaches', () => {
    document.body.innerHTML = '<div id="root"><button tabindex="-1">a</button><fieldset disabled><legend><button id="legend">b</button></legend><input id="off"><a href="#" id="link">c</a></fieldset><button id="on">d</button></div>'
    const root = document.getElementById('root') as HTMLElement
    expect(focusable(root).map(el => el.id)).toEqual(['legend', 'link', 'on'])
    expect(canFocus(document.getElementById('off') as HTMLElement)).toBe(false)
    expect(canFocus(document.getElementById('on') as HTMLElement)).toBe(true)
    document.body.innerHTML = ''
  })
})
