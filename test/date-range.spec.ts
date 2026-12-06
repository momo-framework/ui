import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, ref } from 'vue'
import { Calendar, DateRangePicker, Field } from '../src/index.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const day = (date: string) => document.querySelector<HTMLElement>(`[data-date="${date}"]`) as HTMLElement

describe('Calendar range', () => {
  it('marks the ends and the days between, and previews the end under the pointer', async () => {
    const wrapper = mount(Calendar, { props: { range: { from: '2026-11-10', to: null } }, attachTo: document.body })
    expect(day('2026-11-10').hasAttribute('data-range-start')).toBe(true)
    expect(wrapper.find('[role="grid"]').attributes('aria-multiselectable')).toBe('true')

    day('2026-11-13').dispatchEvent(new PointerEvent('pointerenter'))
    await tick()
    expect(day('2026-11-12').hasAttribute('data-in-range')).toBe(true)
    expect(day('2026-11-13').hasAttribute('data-range-end')).toBe(true)
    day('2026-11-05').dispatchEvent(new FocusEvent('focus'))
    await tick()
    expect(day('2026-11-12').hasAttribute('data-in-range')).toBe(false)
    await wrapper.find('[role="grid"]').trigger('pointerleave')

    await wrapper.setProps({ range: { from: '2026-11-10', to: '2026-11-12' } })
    expect(day('2026-11-11').closest('td')?.getAttribute('aria-selected')).toBe('true')
    expect(day('2026-11-12').hasAttribute('data-selected')).toBe(true)
    expect(day('2026-11-14').closest('td')?.getAttribute('aria-selected')).toBeNull()
    wrapper.unmount()
  })

  it('stays a plain calendar without a range', () => {
    const wrapper = mount(Calendar, { props: { modelValue: '2026-11-10' }, attachTo: document.body })
    day('2026-11-12').dispatchEvent(new PointerEvent('pointerenter'))
    expect(day('2026-11-10').hasAttribute('data-range-start')).toBe(false)
    expect(day('2026-11-10').hasAttribute('data-selected')).toBe(true)
    wrapper.unmount()
  })
})

describe('DateRangePicker', () => {
  const App = (template: string) => {
    const from = ref<string | null>(null)
    const to = ref<string | null>(null)
    const picks: unknown[] = []
    const wrapper = mount(defineComponent({
      components: { DateRangePicker, Field },
      setup: () => ({ from, to, picks }),
      template,
    }), { attachTo: document.body })
    return { wrapper, from, to, picks }
  }

  it('picks the start and the end in the calendar, starts over on an earlier day and closes', async () => {
    const { wrapper, from, to, picks } = App('<Field label="Stay"><DateRangePicker v-model:from="from" v-model:to="to" clearable locale="en" min="2026-11-01" max="2026-11-30" @pick="picks.push($event)" /></Field>')
    const inputs = wrapper.findAll<HTMLInputElement>('[data-part="input"]')
    expect(inputs.map(input => input.attributes('aria-label'))).toEqual(['Start', 'End'])
    expect(inputs[0]!.attributes('id')).toBe(wrapper.find('label').attributes('for'))

    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    day('2026-11-12').click()
    await tick()
    expect([from.value, to.value]).toEqual(['2026-11-12', null])
    day('2026-11-08').click()
    await tick()
    expect([from.value, to.value]).toEqual(['2026-11-08', null])
    day('2026-11-15').click()
    await tick()
    expect([from.value, to.value]).toEqual(['2026-11-08', '2026-11-15'])
    expect(picks).toEqual([{ from: '2026-11-08', to: '2026-11-15' }])
    expect(document.querySelector('[role="grid"]')).toBeNull()
    expect(inputs.map(input => input.element.value)).toEqual(['11/08/2026', '11/15/2026'])

    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    day('2026-11-20').click()
    await tick()
    expect([from.value, to.value]).toEqual(['2026-11-20', null])

    await wrapper.get('[data-part="clear"]').trigger('click')
    expect([from.value, to.value]).toEqual([null, null])
    expect(wrapper.find('[data-part="clear"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('takes typed dates, refuses a wrong or outside one and flags a reversed range', async () => {
    const { wrapper, from, to } = App('<DateRangePicker v-model:from="from" v-model:to="to" locale="ru" max="2026-12-31" placeholder="дд.мм.гггг" />')
    const [start, end] = wrapper.findAll<HTMLInputElement>('[data-part="input"]')
    const root = () => wrapper.get('.m-date-range-picker')
    expect(start!.attributes('placeholder')).toBe('дд.мм.гггг')

    await start!.setValue('10.11.2026')
    await start!.trigger('keydown', { key: 'Enter' })
    await end!.setValue('05.11.2026')
    await end!.trigger('blur')
    expect([from.value, to.value]).toEqual(['2026-11-10', '2026-11-05'])
    expect(root().attributes('data-invalid')).toBeDefined()
    expect(end!.attributes('aria-invalid')).toBe('true')

    await end!.setValue('31.02.2026')
    await end!.trigger('blur')
    expect(to.value).toBe('2026-11-05')
    await end!.setValue('01.01.2030')
    await end!.trigger('blur')
    expect(to.value).toBe('2026-11-05')
    await end!.setValue('20.11.2026')
    await end!.trigger('keydown', { key: 'Enter' })
    expect(to.value).toBe('2026-11-20')
    await end!.setValue('')
    await end!.trigger('blur')
    expect(to.value).toBeNull()
    expect(root().attributes('data-invalid')).toBeUndefined()
    wrapper.unmount()
  })

  it('stays still when disabled and refuses unavailable days', async () => {
    const required = App('<DateRangePicker required />')
    expect(required.wrapper.findAll('[data-part="input"]').map(input => input.attributes('aria-required'))).toEqual(['true', 'true'])
    required.wrapper.unmount()

    const { wrapper, from } = App('<DateRangePicker v-model:from="from" disabled clearable />')
    expect(wrapper.get('[data-part="trigger"]').attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('[data-part="input"]').every(input => input.attributes('disabled') !== undefined)).toBe(true)
    wrapper.unmount()

    const other = App(`<DateRangePicker v-model:from="from" :unavailable="d => d.endsWith('-13')" min="2026-11-01" locale="en" />`)
    const input = other.wrapper.find<HTMLInputElement>('[data-part="input"]')
    await input.setValue('11/13/2026')
    await input.trigger('blur')
    expect(other.from.value).toBeNull()
    await input.setValue('10/30/2026')
    await input.trigger('blur')
    expect(other.from.value).toBeNull()
    other.wrapper.unmount()
    expect(from.value).toBeNull()
  })
})
