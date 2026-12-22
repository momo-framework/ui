import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import type { Component, Ref } from 'vue'
import MomoUI, { DatePicker, DurationInput, Field, Form, NumberInput, Select, TimePicker, TimeRangePicker, useDraft } from '../src/index.ts'
import { parseDuration, parseTime, formatTime } from '../src/times.ts'
import { formatDuration as durationText, periodsOf, steadyStep } from '../src/lib/times.ts'
import { remembered } from '../src/lib/remembered.ts'

const plugin = (locale: string) => ({ global: { plugins: [[MomoUI, { preset: false, locale }] as [typeof MomoUI, object]] } })

const inForm = (control: Component, value: Ref<unknown>, attributes = '') => {
  const sent = vi.fn()
  const invalid = vi.fn()
  const wrapper = mount(defineComponent({
    components: { MForm: Form, Field, Control: control },
    setup: () => ({ value, sent, invalid }),
    template: `<MForm @submit="sent" @invalid="invalid"><Field label="Length" :value="value" required><Control v-model="value" ${attributes} /></Field></MForm>`,
  }), { attachTo: document.body })
  const input = wrapper.get<HTMLInputElement>('input')
  const type = async (text: string) => {
    await input.setValue(text)
    await input.trigger('blur')
  }
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, input, type, submit, sent, invalid }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('text that is not a value', () => {
  it('stops the form on an unread length and lets the corrected one through', async () => {
    const value = ref<unknown>(30)
    const { wrapper, input, type, submit, sent, invalid } = inForm(DurationInput, value, ':max="240"')
    await type('thirty')
    expect(value.value).toBe(30)
    expect(wrapper.get('[data-part="error"]').text()).toBe('Type minutes, h:mm or 1 hr 30 min')
    await submit()
    expect(sent).not.toHaveBeenCalled()
    expect(invalid).toHaveBeenCalledWith([{ name: 'Length', message: 'Type minutes, h:mm or 1 hr 30 min' }])
    expect(document.activeElement).toBe(input.element)

    await type('9 h')
    expect(wrapper.get('[data-part="error"]').text()).toBe('This value is not available')
    await type('45')
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
    await submit()
    expect(sent).toHaveBeenCalledTimes(1)
    expect(value.value).toBe(45)
  })

  it('stops the form on an unread time and on an unread number', async () => {
    const time = inForm(TimePicker, ref<unknown>(540), 'locale="ru" :max="1200"')
    await time.type('abc9xyz30')
    expect(time.wrapper.get('[data-part="error"]').text()).toBe('Enter the time as 09:30')
    await time.type('23:00')
    expect(time.wrapper.get('[data-part="error"]').text()).toBe('This value is not available')
    await time.submit()
    expect(time.sent).not.toHaveBeenCalled()

    const amount = inForm(NumberInput, ref<unknown>(5))
    await amount.type('0x10')
    expect(amount.wrapper.get('[data-part="error"]').text()).toBe('Enter a number like 1234.5')
    await amount.submit()
    expect(amount.sent).not.toHaveBeenCalled()
  })

  it('puts the value back into the text when the form is reset', async () => {
    const { wrapper, input, type } = inForm(DurationInput, ref<unknown>(30))
    await type('soon')
    await wrapper.get('form').trigger('reset')
    expect(input.element.value).toBe('30 min')
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
  })

  it('leaves the field with the control, and says nothing in a disabled one', async () => {
    const shown = ref(true)
    const disabled = ref(false)
    const wrapper = mount(defineComponent({
      components: { Field, DurationInput },
      setup: () => ({ shown, disabled }),
      template: '<Field label="Length" :disabled="disabled"><DurationInput v-if="shown" /></Field>',
    }))
    await wrapper.get('input').setValue('soon')
    await wrapper.get('input').trigger('blur')
    expect(wrapper.find('[data-part="error"]').exists()).toBe(true)
    disabled.value = true
    await nextTick()
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
    disabled.value = false
    shown.value = false
    await nextTick()
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
  })

  it('reports whether the text can be read, without a field', async () => {
    const wrapper = mount(DurationInput, { props: { modelValue: 30 } })
    await wrapper.get('input').setValue('soon')
    await wrapper.get('input').trigger('blur')
    await wrapper.get('input').setValue('30')
    await wrapper.get('input').trigger('blur')
    expect(wrapper.emitted('validity')).toEqual([[false], [true]])
  })
})

describe('reading a time', () => {
  it('reads a whole text only', () => {
    for (const text of ['abc9xyz30', '-9:20', '9:20 am pm', 'am 9:20 pm', '9:20 later', '.9', '9 am 30', 'noon']) {
      expect(parseTime(text), text).toBeNull()
    }
    expect(parseTime('9 30')).toBe(570)
    expect(parseTime('9 : 30')).toBe(570)
    expect(parseTime('pm 2:30')).toBe(870)
    expect(parseTime('9:20 a.m.')).toBe(560)
  })

  it('reads back everything it writes in both cycles', () => {
    for (const locale of ['hy', 'ru', 'en', 'ko', 'es']) {
      for (const cycle of [12, 24] as const) {
        for (let minute = 0; minute < 24 * 60; minute += 35) {
          expect(parseTime(formatTime(minute, cycle, locale), locale), `${locale} ${cycle} ${minute}`).toBe(minute)
        }
      }
    }
  })

  it.each([12, 24] as const)('keeps midnight at the end of a range in the %i-hour cycle', async (cycle) => {
    const from = ref<number | null>(22 * 60)
    const to = ref<number | null>(24 * 60)
    const wrapper = mount(defineComponent({
      components: { TimeRangePicker },
      setup: () => ({ from, to, cycle }),
      template: '<TimeRangePicker v-model:from="from" v-model:to="to" locale="en-US" :hour-cycle="cycle" />',
    }))
    const end = wrapper.findAll('input')[1]!
    await end.trigger('blur')
    expect(to.value).toBe(24 * 60)
    to.value = 23 * 60
    await nextTick()
    await end.setValue(cycle === 12 ? '12 am' : '0:00')
    await end.trigger('blur')
    expect(to.value).toBe(24 * 60)
    expect(wrapper.attributes('data-invalid')).toBeUndefined()
  })
})

describe('the end filled from the length', () => {
  it('never lands on an unavailable time or before the start', async () => {
    const wrapper = mount(TimeRangePicker, { ...plugin('en'), attachTo: document.body, props: { from: null, to: null, max: 1439, duration: 60, unavailable: (minute: number) => minute === 700 } })
    const sync = (end: 'from' | 'to') => (value: number | null) => wrapper.setProps({ [end]: value })
    await wrapper.setProps({ 'onUpdate:from': sync('from'), 'onUpdate:to': sync('to') })
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await flushPromises()
    const clock = wrapper.findComponent({ name: 'Clock' })
    for (const [start, end] of [[600, 660], [640, null], [1439, null], [1400, 1439]] as const) {
      clock.vm.$emit('update:modelValue', start)
      await flushPromises()
      expect([wrapper.props('from'), wrapper.props('to')], String(start)).toEqual([start, end])
    }
    wrapper.unmount()
  })
})

describe('reading a length', () => {
  it('refuses a length no number can hold', async () => {
    const long = '9'.repeat(400)
    for (const text of [long, `${long}:30`, `${long} h`, '9007199254740993']) {
      expect(parseDuration(text)).toBeNull()
    }
    const wrapper = mount(DurationInput, { props: { modelValue: 30 } })
    await wrapper.get('input').setValue(long)
    await wrapper.get('input').trigger('blur')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('takes only a finite positive step', async () => {
    expect([0, -5, Number.NaN, Number.POSITIVE_INFINITY, 15, 0.5, 0.1, 2.4].map(step => steadyStep(step))).toEqual([5, 5, 5, 5, 15, 1, 5, 2])
    for (const step of [0, -5, Number.NaN]) {
      const length = mount(DurationInput, { props: { modelValue: 30, step } })
      await length.get('input').trigger('keydown', { key: 'ArrowUp' })
      expect(length.emitted('update:modelValue')).toEqual([[35]])
      const time = mount(TimePicker, { props: { modelValue: 540, step } })
      await time.get('input').trigger('keydown', { key: 'ArrowDown' })
      expect(time.emitted('update:modelValue')).toEqual([[535]])
    }
  })
})

describe('the end of a range', () => {
  const pick = async (from: Ref<number | null>, to: Ref<number | null>, unavailable: (minute: number) => boolean) => {
    const wrapper = mount(defineComponent({
      components: { TimeRangePicker },
      setup: () => ({ from, to, unavailable }),
      template: '<TimeRangePicker v-model:from="from" v-model:to="to" locale="ru" :unavailable="unavailable" />',
    }), { attachTo: document.body })
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await flushPromises()
    document.querySelector('[data-part="dial"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
    await flushPromises()
    return wrapper
  }

  it('is left to the person where the moved one is not available', async () => {
    const from = ref<number | null>(600)
    const to = ref<number | null>(660)
    await pick(from, to, minute => minute === 720)
    expect(from.value).toBe(660)
    expect(to.value).toBeNull()
  })

  it('is flagged when the limits change under it', async () => {
    const closed = ref<number | null>(null)
    const wrapper = mount(defineComponent({
      components: { Field, TimeRangePicker },
      setup: () => ({ unavailable: (minute: number) => minute === closed.value }),
      template: '<Field label="Away"><TimeRangePicker :from="600" :to="660" :unavailable="unavailable" /></Field>',
    }))
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
    closed.value = 660
    await nextTick()
    expect(wrapper.get('[data-part="error"]').text()).toBe('This value is not available')
    closed.value = 600
    await nextTick()
    expect(wrapper.find('[data-part="error"]').exists()).toBe(true)
  })

  it('names the text it cannot read and drops it with the form', async () => {
    const wrapper = mount(defineComponent({
      components: { MForm: Form, Field, TimeRangePicker },
      template: '<MForm><Field label="Away"><TimeRangePicker :from="600" :to="660" locale="ru" /></Field></MForm>',
    }))
    const end = wrapper.findAll('input')[1]!
    await end.setValue('late')
    await end.trigger('blur')
    expect(wrapper.get('[data-part="error"]').text()).toBe('Enter the time as 09:30')
    await wrapper.get('form').trigger('reset')
    expect(end.element.value).toBe('11:00')
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
  })
})

describe('reading a number', () => {
  const make = (props: Record<string, unknown> = {}, locale = 'en') => {
    const wrapper = mount(NumberInput, { ...plugin(locale), props: { 'modelValue': 5, 'onUpdate:modelValue': (value: number | null) => wrapper.setProps({ modelValue: value }), ...props } })
    const type = async (text: string) => {
      await wrapper.get('input').setValue(text)
      await wrapper.get('input').trigger('blur')
      return wrapper.props('modelValue')
    }
    return { wrapper, type }
  }

  it('refuses what is not a decimal and keeps the value and the text', async () => {
    const { wrapper, type } = make()
    for (const text of ['0x10', '0b10', '1e999', '-1e999', '9'.repeat(400), `-${'9'.repeat(400)}`, '1e5', '1.2.3', '12a', '1,5']) {
      expect(await type(text), text).toBe(5)
      expect(wrapper.get('input').element.value).toBe(text)
      expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
    }
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(await type('6')).toBe(6)
    expect(wrapper.get('input').attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.emitted('validity')).toEqual([[false], [true]])
  })

  it('reads a sign, a bare fraction and groups the way the locale writes them', async () => {
    const en = make()
    expect(await en.type('+7')).toBe(7)
    expect(await en.type('.5')).toBe(0.5)
    expect(await en.type('5.')).toBe(5)
    expect(await en.type('1,234,567.5')).toBe(1234567.5)
    expect(await make({}, 'ru').type('-1 234,5')).toBe(-1234.5)
    expect(await make({}, 'hy').type('1 234,5')).toBe(1234.5)
    expect(await make({}, 'de').type('1.234,5')).toBe(1234.5)
    expect(await make({}, 'de').type('1.5')).toBe(1.5)
  })

  it('reads its own currency and percent back', async () => {
    const money = make({ format: { style: 'currency', currency: 'USD' } })
    await money.wrapper.get('input').trigger('blur')
    expect(money.wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(await money.type('$2.50')).toBe(2.5)
    const share = make({ format: { style: 'percent' }, modelValue: 0.5 })
    expect(await share.type('70%')).toBe(0.7)
  })

  it('keeps the scale of a percent shown without fractions', async () => {
    const share = make({ format: { style: 'percent', maximumFractionDigits: 0 }, modelValue: null })
    expect(await share.type('25%')).toBe(0.25)
    expect(share.wrapper.get('input').element.value).toBe('25%')
    expect(await share.type('1%')).toBe(0.01)
    expect(await share.type('33.4%')).toBe(0.33)
  })

  it('reads groups only where the locale puts them', async () => {
    const en = make()
    for (const text of ['1 2 3', '1,23,456', '12,3456', '1234,567']) {
      expect(await en.type(text), text).toBe(5)
    }
    expect(await make({}, 'hi-IN').type('12,34,567')).toBe(1234567)
    expect(await make({}, 'ru').type('12 34')).toBe(5)
    expect(await make({}, 'ru').type(' 1 234 567 ')).toBe(1234567)
  })

  it('stays inside the limits after rounding', async () => {
    const low = make({ min: 0.4, max: 9.6, format: { maximumFractionDigits: 0 } })
    expect(await low.type('0')).toBe(0.4)
    expect(await low.type('9.9')).toBe(9.6)
  })

  it('leaves Home and End to the caret without limits', async () => {
    const { wrapper } = make()
    for (const key of ['Home', 'End']) {
      const event = new KeyboardEvent('keydown', { key, cancelable: true })
      wrapper.get('input').element.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    }
    const bounded = make({ min: 1, max: 9 })
    await bounded.wrapper.get('input').trigger('keydown', { key: 'End' })
    expect(bounded.wrapper.props('modelValue')).toBe(9)
  })

  it('reads a number where the locale writes no groups', async () => {
    const real = Intl.NumberFormat.prototype.formatToParts
    const parts = vi.spyOn(Intl.NumberFormat.prototype, 'formatToParts').mockImplementation(function (this: Intl.NumberFormat, ...given) {
      return real.apply(this, given).filter(item => item.type !== 'group')
    })
    expect(await make().type('12')).toBe(12)
    parts.mockRestore()
  })

  it('ignores a step that leads nowhere', async () => {
    const { wrapper } = make({ step: Number.POSITIVE_INFINITY })
    await wrapper.get('input').trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('reading a date', () => {
  it('stops the form on an unread date and keeps the last good one out of the submit', async () => {
    const value = ref<unknown>('2026-12-31')
    const { wrapper, input, type, submit, sent, invalid } = inForm(DatePicker, value)
    await type('bad')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('[data-part="error"]').text()).toBe('Enter the date as 11/22/2006')
    await submit()
    expect(sent).not.toHaveBeenCalled()
    expect(invalid).toHaveBeenCalledTimes(1)
    await type('1/5/2026')
    expect(value.value).toBe('2026-01-05')
    await submit()
    expect(sent).toHaveBeenCalledTimes(1)
  })

  it('names a date out of the limits, also when the limits move under it', async () => {
    const value = ref<unknown>('2026-03-10')
    const { wrapper, type, submit, sent } = inForm(DatePicker, value, 'max="2026-06-30"')
    await type('7/1/2026')
    expect(wrapper.get('[data-part="error"]').text()).toBe('This value is not available')
    expect(value.value).toBe('2026-03-10')
    await type('3/10/2026')
    expect(wrapper.find('[data-part="error"]').exists()).toBe(false)
    const limited = mount(DatePicker, { ...plugin('en'), props: { modelValue: '2026-03-10', min: '2026-01-01' } })
    expect(limited.get('input').attributes('aria-invalid')).toBeUndefined()
    await limited.setProps({ min: '2026-04-01' })
    expect(limited.get('input').attributes('aria-invalid')).toBe('true')
    expect(limited.emitted('update:modelValue')).toBeUndefined()
    expect(limited.emitted('validity')).toEqual([[false]])
    await submit()
    expect(sent).toHaveBeenCalledTimes(1)
  })

  it('puts the date back on reset and when the same day is picked again', async () => {
    const value = ref<unknown>('2026-12-31')
    const { wrapper, input, type } = inForm(DatePicker, value)
    await type('nonsense')
    await wrapper.get('form').trigger('reset')
    expect(input.element.value).toBe('12/31/2026')
    await type('nonsense')
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await flushPromises()
    const day = document.querySelector<HTMLElement>('[data-date="2026-12-31"]') as HTMLElement
    day.click()
    await flushPromises()
    expect(input.element.value).toBe('12/31/2026')
    expect(input.attributes('aria-invalid')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('reading a length in every language', () => {
  it('reads back what formatDuration writes', () => {
    for (const locale of ['de', 'fr', 'ja', 'ar-EG', 'pl', 'zh', 'ko', 'tr', 'en', 'ru', 'hy']) {
      for (const minutes of [45, 60, 150]) {
        expect(parseDuration(durationText(minutes, locale), locale), `${locale} ${minutes}`).toBe(minutes)
      }
    }
    expect(parseDuration('2 Std. 30 Min.')).toBeNull()
  })

  it('keeps one formatter per language and forgets the oldest past the limit', () => {
    let built = 0
    const make = remembered((key) => {
      built += 1
      return key.length
    })
    make('a')
    make('a')
    expect(built).toBe(1)
    for (let i = 0; i < 70; i += 1) {
      make(`k${i}`)
    }
    make('a')
    expect(built).toBe(72)
    expect(periodsOf('en')).toBe(periodsOf('en'))
  })
})

describe('the end of the day', () => {
  it('tells the end of the day from the start of the next one', async () => {
    const end = mount(TimePicker, { ...plugin('en'), props: { 'modelValue': null, 'min': 60, 'max': 1440, 'hourCycle': 24 as const, 'onUpdate:modelValue': (value: number | null) => end.setProps({ modelValue: value }) } })
    const input = end.get('input')
    await input.setValue('24:00')
    await input.trigger('blur')
    expect(end.props('modelValue')).toBe(1440)
    expect(input.element.value).toBe('24:00')
    await input.setValue('0:00')
    await input.trigger('blur')
    expect(end.props('modelValue')).toBe(1440)
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(end.props('modelValue')).toBe(1440)
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(end.props('modelValue')).toBe(1435)

    const day = mount(TimePicker, { ...plugin('en'), props: { 'modelValue': null, 'hourCycle': 24 as const, 'onUpdate:modelValue': (value: number | null) => day.setProps({ modelValue: value }) } })
    await day.get('input').setValue('0:00')
    await day.get('input').trigger('blur')
    expect(day.props('modelValue')).toBe(0)
    await day.get('input').setValue('24:00')
    await day.get('input').trigger('blur')
    expect(day.props('modelValue')).toBe(0)
    expect(day.get('input').attributes('aria-invalid')).toBe('true')
  })
})

describe('a number with a format written in the template', () => {
  it('keeps a wrong text when the page around it is drawn again, and takes a new format', async () => {
    const page = ref(0)
    const style = ref('percent')
    const wrapper = mount(defineComponent({
      components: { NumberInput },
      setup: () => ({ page, style, share: ref(0.15) }),
      template: '<NumberInput v-model="share" :format="{ style }" /><p>{{ page }}</p>',
    }), plugin('en'))
    const input = wrapper.get('input')
    await input.setValue('a third')
    await input.trigger('blur')
    page.value = 1
    await nextTick()
    expect(input.element.value).toBe('a third')
    expect(input.attributes('aria-invalid')).toBe('true')
    style.value = 'decimal'
    await nextTick()
    expect(input.element.value).toBe('0.15')
  })
})

describe('a control of an app', () => {
  it('keeps a text that is still typed quiet, and the form refuses it with the reason', async () => {
    const waiting = ref(true)
    const Code = defineComponent({
      setup() {
        useDraft(() => 'Enter a code like AB-12', () => {}, () => {}, undefined, () => waiting.value)
      },
      template: '<input>',
    })
    const { wrapper, sent } = inForm(Code, ref('AB'))
    expect(wrapper.text()).not.toContain('AB-12')
    waiting.value = false
    await nextTick()
    expect(wrapper.text()).toContain('AB-12')
    waiting.value = true
    await nextTick()
    expect(wrapper.text()).not.toContain('AB-12')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(sent).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('AB-12')
  })

  it('keeps the name of its own list inside a field with a label', () => {
    const wrapper = mount(defineComponent({
      components: { Field, MSelect: Select },
      template: '<Field label="Phone"><MSelect :model-value="null" :options="[]" aria-label="Country" /></Field>',
    }))
    expect(wrapper.get('[role="combobox"]').attributes()).toMatchObject({ 'aria-label': 'Country' })
    expect(wrapper.get('[role="combobox"]').attributes('aria-labelledby')).toBeUndefined()
  })
})
