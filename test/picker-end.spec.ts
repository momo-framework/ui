import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { DatePicker, DateRangePicker, DurationInput, TimePicker, TimeRangePicker } from '../src/index.ts'

const fields = [
  ['DatePicker', DatePicker, { modelValue: '2026-12-08' }],
  ['DateRangePicker', DateRangePicker, { from: '2026-12-08', to: '2026-12-10' }],
  ['TimePicker', TimePicker, { modelValue: 540 }],
  ['TimeRangePicker', TimeRangePicker, { from: 540, to: 600, clearable: false }],
  ['DurationInput', DurationInput, { modelValue: 30 }],
] as const

describe('the end of a date or time field', () => {
  it.each(fields)('%s keeps clear and trigger together, last in the field', (_, component, values) => {
    const wrapper = mount(component as never, { props: { clearable: true, ...values } } as never) as ReturnType<typeof mount>
    const parts = [...wrapper.element.children].map(child => child.getAttribute('data-part'))
    expect(parts.at(-1)).toBe('end')
    const end = wrapper.get('[data-part="end"]')
    expect(end.find('[data-part="clear"]').exists()).toBe(!('clearable' in values))
    expect(end.find('[data-part="trigger"]').exists()).toBe(true)
    wrapper.unmount()
  })
})
