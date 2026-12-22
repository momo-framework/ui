import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, ref } from 'vue'
import { DurationInput, Field } from '../src/index.ts'
import { parseDuration } from '../src/times.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

describe('parseDuration', () => {
  it('reads minutes, h:mm and lengths with units of three languages', () => {
    expect(parseDuration('90')).toBe(90)
    expect(parseDuration('1:30')).toBe(90)
    expect(parseDuration('2.05')).toBe(125)
    expect(parseDuration('1:75')).toBeNull()
    expect(parseDuration('1 h 30 min')).toBe(90)
    expect(parseDuration('1h30m')).toBe(90)
    expect(parseDuration('1,5 ч')).toBe(90)
    expect(parseDuration('2 часа 15 мин.')).toBe(135)
    expect(parseDuration('1ժ 30ր')).toBe(90)
    expect(parseDuration('45 րոպե')).toBe(45)
    expect(parseDuration('3 days')).toBeNull()
    expect(parseDuration('soon')).toBeNull()
    expect(parseDuration('1 h and 5 min')).toBeNull()
  })
})

describe('DurationInput', () => {
  it('shows the length in words, takes a typed one and refuses one outside its limits', async () => {
    const minutes = ref<number | null>(30)
    const wrapper = mount(defineComponent({
      components: { DurationInput, Field },
      setup: () => ({ minutes }),
      template: '<Field label="Length" hint="How long"><DurationInput v-model="minutes" :min="5" :max="240" clearable required /></Field>',
    }), { attachTo: document.body })
    const input = wrapper.find('input')
    expect((input.element as HTMLInputElement).value).toBe('30 min')
    expect(input.attributes('placeholder')).toBe('1 hr 30 min')
    expect(input.attributes('aria-describedby')).toBeTruthy()
    expect(input.attributes('aria-required')).toBe('true')

    await input.setValue('1:45')
    await input.trigger('blur')
    expect(minutes.value).toBe(105)
    expect((input.element as HTMLInputElement).value).toBe('1 hr 45 min')

    await input.setValue('5 h')
    await input.trigger('keydown', { key: 'Enter' })
    expect(minutes.value).toBe(105)
    expect(wrapper.find('[data-scope="duration-input"][data-part="root"]').attributes('data-invalid')).toBeDefined()
    expect(input.attributes('aria-invalid')).toBe('true')

    await input.setValue('')
    await input.trigger('blur')
    expect(minutes.value).toBeNull()

    minutes.value = 60
    await tick()
    await wrapper.find('[data-part="clear"]').trigger('click')
    expect(minutes.value).toBeNull()
    wrapper.unmount()
  })

  it('steps by its step and by an hour with Shift, within its limits, and ignores other keys', async () => {
    const minutes = ref<number | null>(null)
    const wrapper = mount(DurationInput, { props: { 'modelValue': minutes.value, 'onUpdate:modelValue': (value: number | null) => wrapper.setProps({ modelValue: (minutes.value = value) }), 'step': 15, 'max': 120 } })
    const input = wrapper.find('input')
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(minutes.value).toBe(15)
    await input.trigger('keydown', { key: 'ArrowUp', shiftKey: true })
    expect(minutes.value).toBe(60)
    await input.trigger('keydown', { key: 'ArrowUp', shiftKey: true })
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(minutes.value).toBe(120)
    await wrapper.setProps({ modelValue: 50 })
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(minutes.value).toBe(45)
    await wrapper.setProps({ modelValue: 50 })
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(minutes.value).toBe(60)
    await input.trigger('keydown', { key: 'a' })
    expect(minutes.value).toBe(60)
  })

  it('offers the usual lengths in its limits, marks the chosen one and puts it in', async () => {
    const minutes = ref<number | null>(45)
    const wrapper = mount(defineComponent({
      components: { DurationInput },
      setup: () => ({ minutes }),
      template: '<DurationInput v-model="minutes" :min="30" :max="90" locale="ru" />',
    }), { attachTo: document.body })
    await wrapper.find('[data-part="trigger"]').trigger('click')
    await tick()
    const items = [...document.querySelectorAll<HTMLElement>('[data-scope="menu"][data-part="item"]')]
    expect(items.map(item => item.textContent?.trim())).toEqual(['30 мин', '45 мин', '1 ч', '1 ч 30 мин'])
    expect(items[1]?.getAttribute('aria-checked')).toBe('true')
    items[3]?.click()
    await tick()
    expect(minutes.value).toBe(90)
    wrapper.unmount()
  })

  it('has no menu without lengths to offer and no cross while empty or disabled', () => {
    const wrapper = mount(DurationInput, { props: { modelValue: 20, presets: [], clearable: true, disabled: true } })
    expect(wrapper.find('[data-part="trigger"]').exists()).toBe(false)
    expect(wrapper.find('[data-part="clear"]').exists()).toBe(false)
    expect(wrapper.find('input').attributes('disabled')).toBeDefined()
  })

  it('has no upper limit unless given one', async () => {
    const wrapper = mount(DurationInput, { props: { modelValue: 990 } })
    await wrapper.find('input').trigger('keydown', { key: 'ArrowUp', shiftKey: true })
    expect(wrapper.emitted('update:modelValue')).toEqual([[1020]])
  })
})
