import { flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { Clock, Field, TimePicker, TimeRangePicker } from '../src/index.ts'
import { formatDuration, formatTime, hourCycleOf, parseTime } from '../src/times.ts'
import { blockedBy, lastMinute, periodsOf, snapStep, walk } from '../src/lib/times.ts'
import { useTimeText } from '../src/composables/time-text.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const key = (name: string, extra: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...extra })

const box = { left: 0, top: 0, width: 256, height: 256, right: 256, bottom: 256, x: 0, y: 0, toJSON: () => ({}) } as DOMRect

function pointer(type: string, x: number, y: number, extra: PointerEventInit = {}): PointerEvent {
  return new PointerEvent(type, { clientX: x, clientY: y, button: 0, pointerId: 1, bubbles: true, cancelable: true, ...extra })
}

function dialOf(wrapper: VueWrapper | Element): HTMLElement {
  const root = 'element' in wrapper ? wrapper.element : wrapper
  const dial = (root as Element).querySelector('[data-part="dial"]') as HTMLElement
  vi.spyOn(dial, 'getBoundingClientRect').mockReturnValue(box)
  return dial
}

const at = (minuteOrHour: number, radius = 100) => {
  const angle = (minuteOrHour * Math.PI) / 6
  return [128 + radius * Math.sin(angle), 128 - radius * Math.cos(angle)] as const
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('times', () => {
  it('reads the hour cycle and the day periods of a language', () => {
    expect(hourCycleOf('ru')).toBe(24)
    expect(hourCycleOf('en-US')).toBe(12)
    expect(periodsOf('en-US')).toEqual(['AM', 'PM'])
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function () {
      return { formatToParts: () => [], resolvedOptions: () => ({}) } as unknown as Intl.DateTimeFormat
    } as unknown as typeof Intl.DateTimeFormat)
    expect(periodsOf('xx')).toEqual(['AM', 'PM'])
    expect(hourCycleOf('xx')).toBe(24)
  })

  it('writes a time in the cycle of the language', () => {
    expect(formatTime(9 * 60 + 5)).toBe('09:05')
    expect(formatTime(24 * 60)).toBe('24:00')
    expect(formatTime(0, 12, 'en-US')).toBe('12:00 AM')
    expect(formatTime(13 * 60 + 30, 12, 'en-US')).toBe('1:30 PM')
  })

  it('reads a typed time in many shapes', () => {
    expect(parseTime('9')).toBe(540)
    expect(parseTime('930')).toBe(570)
    expect(parseTime('0930')).toBe(570)
    expect(parseTime('14.5')).toBe(845)
    expect(parseTime('14:30')).toBe(870)
    expect(parseTime('24:00')).toBe(1440)
    expect(parseTime('2pm')).toBe(840)
    expect(parseTime('2:30 PM', 'en-US')).toBe(870)
    expect(parseTime('12 am')).toBe(0)
    expect(parseTime('11a')).toBe(660)
    expect(parseTime('9 AM', 'en-US')).toBe(540)
    expect(parseTime('')).toBeNull()
    expect(parseTime('1:2:3')).toBeNull()
    expect(parseTime('12345')).toBeNull()
    expect(parseTime('13 pm')).toBeNull()
    expect(parseTime('9:75')).toBeNull()
    expect(parseTime('24:30')).toBeNull()
    expect(parseTime('25')).toBeNull()
  })

  it('writes a length in hours and minutes', () => {
    expect(formatDuration(0, 'en')).toBe('0 min')
    expect(formatDuration(45, 'en')).toBe('45 min')
    expect(formatDuration(240, 'en')).toBe('4 hr')
    expect(formatDuration(270, 'en')).toBe('4 hr 30 min')
    expect(formatDuration(270, 'hy-AM')).toBe('4 ժ 30 ր')
    expect(formatDuration(90, 'ru')).toBe('1 ч 30 мин')
    expect(formatDuration(90, 'de')).toBe(`${new Intl.NumberFormat('de', { style: 'unit', unit: 'hour', unitDisplay: 'short' }).format(1)} ${new Intl.NumberFormat('de', { style: 'unit', unit: 'minute', unitDisplay: 'short' }).format(30)}`)
  })

  it('walks past the minutes that are blocked', () => {
    const limits = { min: 60, max: 120, unavailable: (m: number) => m === 90 }
    expect(blockedBy(limits, 30)).toBe(true)
    expect(blockedBy(limits, 150)).toBe(true)
    expect(blockedBy(limits, 90)).toBe(true)
    expect(blockedBy({}, 90)).toBe(false)
    expect(walk(limits, 75, 15)).toBe(75)
    expect(walk(limits, 90, 15)).toBe(105)
    expect(walk(limits, 90, -30)).toBe(60)
    expect(walk(limits, 1400, 60)).toBeNull()
    expect(snapStep(67, 15, 1)).toBe(75)
    expect(snapStep(67, 15, -1)).toBe(60)
    expect(lastMinute({ max: 1440 })).toBe(1440)
    expect(lastMinute({})).toBe(1439)
  })

  it('keeps a text and a minute together and steps with the arrows', () => {
    const model = ref<number | null>(null)
    const limits = ref<{ min?: number, max?: number }>({ min: 60, max: 1440 })
    const time = useTimeText(model, { cycle: 24, locale: 'ru', step: 15, limits: () => limits.value })
    time.nudge(key('ArrowUp'))
    expect(model.value).toBe(60)
    time.nudge(key('ArrowUp', { shiftKey: true }))
    expect(model.value).toBe(120)
    time.nudge(key('Tab'))
    expect(model.value).toBe(120)
    model.value = null
    time.nudge(key('ArrowDown'))
    expect(model.value).toBe(1440)
    time.nudge(key('ArrowUp'))
    expect(model.value).toBe(1440)
    limits.value = {}
    model.value = null
    time.nudge(key('ArrowDown'))
    expect(model.value).toBe(1439)
    model.value = null
    time.nudge(key('ArrowUp'))
    expect(model.value).toBe(0)
  })
})

describe('Clock', () => {
  it('picks the hour on two rings, then the minutes, and says when it is done', async () => {
    const wrapper = mount(Clock, { props: { modelValue: null, locale: 'ru', step: 5 }, attachTo: document.body })
    expect(wrapper.get('[data-part="segment"][data-kind="hours"]').text()).toBe('--')
    expect(wrapper.find('[data-part="hand"]').exists()).toBe(false)
    const dial = dialOf(wrapper)
    dial.dispatchEvent(pointer('pointerdown', ...at(3, 64)))
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([15 * 60])
    await wrapper.setProps({ modelValue: 15 * 60 })
    dial.dispatchEvent(pointer('pointermove', ...at(0, 64)))
    await wrapper.setProps({ modelValue: 0 })
    expect(wrapper.get('[data-part="number"][data-selected]').text()).toBe('00')
    dial.dispatchEvent(pointer('pointermove', ...at(0)))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([12 * 60])
    await wrapper.setProps({ modelValue: 12 * 60 })
    dial.dispatchEvent(pointer('pointerup', 0, 0))
    await nextTick()
    expect(wrapper.emitted('update:view')?.at(-1)).toEqual(['minutes'])
    await wrapper.setProps({ view: 'minutes' })
    dial.dispatchEvent(pointer('pointerdown', ...at(7 / 5)))
    dial.dispatchEvent(pointer('pointerup', 0, 0))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([12 * 60 + 5])
    await wrapper.setProps({ modelValue: 12 * 60 + 7 })
    expect(wrapper.find('[data-part="pin"]').exists()).toBe(true)
    expect(wrapper.emitted('pick')?.at(-1)).toEqual([12 * 60 + 5])
    dial.dispatchEvent(pointer('pointermove', ...at(3)))
    dial.dispatchEvent(pointer('pointerup', 0, 0))
    dial.dispatchEvent(pointer('pointerdown', ...at(3), { button: 2 }))
    expect(wrapper.emitted('pick')).toHaveLength(1)
    await wrapper.get('[data-part="segment"][data-kind="hours"]').trigger('click')
    expect(wrapper.emitted('update:view')?.at(-1)).toEqual(['hours'])
    await wrapper.get('[data-part="segment"][data-kind="minutes"]').trigger('click')
    expect(wrapper.emitted('update:view')?.at(-1)).toEqual(['minutes'])
    wrapper.unmount()
  })

  it('takes the size of a box without layout', async () => {
    const wrapper = mount(Clock, { props: { modelValue: 600, locale: 'ru' } })
    const dial = wrapper.get('[data-part="dial"]').element as HTMLElement
    vi.spyOn(dial, 'getBoundingClientRect').mockReturnValue({ ...box, width: 0, height: 0 })
    dial.dispatchEvent(pointer('pointerdown', ...at(6)))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([6 * 60])
  })

  it('skips what is blocked and keeps the hand on the shortest way', async () => {
    const wrapper = mount(Clock, { props: { modelValue: 23 * 60, locale: 'ru', min: 8 * 60 + 30, max: 23 * 60 + 30, step: 15, unavailable: (m: number) => m === 9 * 60 + 15 } })
    expect(wrapper.findAll('[data-part="number"][data-unavailable]').map(n => n.text())).toEqual(['1', '2', '3', '4', '5', '6', '7', '00'])
    const dial = dialOf(wrapper)
    dial.dispatchEvent(pointer('pointerdown', ...at(2)))
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    dial.dispatchEvent(pointer('pointermove', ...at(8)))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([8 * 60 + 30])
    await wrapper.setProps({ modelValue: 9 * 60 })
    await wrapper.setProps({ view: 'minutes' })
    expect(wrapper.findAll('[data-part="number"][data-unavailable]').map(n => n.text())).toEqual(['15'])
    await wrapper.setProps({ modelValue: 9 * 60 + 45 })
    const hand = () => wrapper.get('[data-part="hand"]').attributes('style')
    expect(hand()).toContain('rotate(270deg)')
    await wrapper.setProps({ modelValue: 9 * 60 })
    expect(hand()).toContain('rotate(360deg)')
  })

  it('walks with the keyboard and takes typed digits', async () => {
    vi.useFakeTimers()
    const model = ref<number | null>(null)
    const view = ref<'hours' | 'minutes'>('hours')
    const picked = vi.fn()
    const wrapper = mount(defineComponent({
      components: { Clock },
      setup: () => ({ model, view, picked }),
      template: '<Clock v-model="model" v-model:view="view" locale="ru" :step="15" @pick="picked" />',
    }))
    const dial = wrapper.get('[data-part="dial"]').element
    const press = async (name: string) => {
      dial.dispatchEvent(key(name))
      await nextTick()
    }
    await press('ArrowUp')
    expect(model.value).toBe(0)
    model.value = null
    await nextTick()
    await press('ArrowDown')
    expect(model.value).toBe(1439)
    await press('ArrowRight')
    expect(model.value).toBe(59)
    await press('ArrowLeft')
    expect(model.value).toBe(1439)
    await press('Home')
    expect(model.value).toBe(0)
    await press('End')
    expect(model.value).toBe(1425)
    await press('1')
    expect(model.value).toBe(60 + 45)
    await press('4')
    expect(model.value).toBe(14 * 60 + 45)
    expect(view.value).toBe('minutes')
    await press('ArrowUp')
    expect(model.value).toBe(15 * 60)
    await press('3')
    await press('0')
    expect(model.value).toBe(15 * 60 + 30)
    expect(picked).toHaveBeenCalledWith(15 * 60 + 30)
    await press('7')
    expect(model.value).toBe(15 * 60 + 7)
    expect(picked).toHaveBeenCalledTimes(2)
    view.value = 'hours'
    await nextTick()
    await press('3')
    expect(view.value).toBe('minutes')
    view.value = 'hours'
    await nextTick()
    await press('2')
    vi.advanceTimersByTime(1500)
    await press('1')
    expect(model.value).toBe(60 + 7)
    await press('9')
    expect(model.value).toBe(19 * 60 + 7)
    view.value = 'hours'
    await nextTick()
    await press(':')
    expect(view.value).toBe('minutes')
    await press('Enter')
    expect(picked).toHaveBeenCalledTimes(3)
    const stray = key('x')
    dial.dispatchEvent(stray)
    expect(stray.defaultPrevented).toBe(false)
    model.value = null
    await nextTick()
    await press(' ')
    expect(picked).toHaveBeenCalledTimes(3)
    wrapper.unmount()
  })

  it('finds no free minute on the keyboard when everything is blocked', () => {
    const wrapper = mount(Clock, { props: { modelValue: null, locale: 'ru', unavailable: () => true } })
    const dial = wrapper.get('[data-part="dial"]').element
    dial.dispatchEvent(key('ArrowUp'))
    dial.dispatchEvent(key('Home'))
    dial.dispatchEvent(key('End'))
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.findAll('[data-part="number"][data-unavailable]')).toHaveLength(24)
  })

  it('splits the day into AM and PM in a 12-hour language', async () => {
    const model = ref<number | null>(14 * 60 + 15)
    const wrapper = mount(defineComponent({
      components: { Clock },
      setup: () => ({ model }),
      template: '<Clock v-model="model" locale="en-US" />',
    }), { attachTo: document.body })
    expect(wrapper.get('[data-kind="hours"]').text()).toBe('2')
    const [am, pm] = wrapper.findAll('[data-part="period"]')
    expect(pm!.attributes('aria-pressed')).toBe('true')
    await am!.trigger('click')
    expect(model.value).toBe(2 * 60 + 15)
    await am!.trigger('click')
    expect(model.value).toBe(2 * 60 + 15)
    const dial = dialOf(wrapper)
    dial.dispatchEvent(key('p'))
    await nextTick()
    expect(model.value).toBe(14 * 60 + 15)
    dial.dispatchEvent(key('A'))
    await nextTick()
    expect(model.value).toBe(2 * 60 + 15)
    dial.dispatchEvent(pointer('pointerdown', ...at(0)))
    await nextTick()
    expect(model.value).toBe(15)
    dial.dispatchEvent(key('1'))
    dial.dispatchEvent(key('1'))
    await nextTick()
    expect(model.value).toBe(11 * 60 + 15)
    await wrapper.findAll('[data-part="period"]')[1]!.trigger('click')
    await wrapper.get('[data-kind="hours"]').trigger('click')
    dial.dispatchEvent(key('1'))
    await nextTick()
    expect(model.value).toBe(13 * 60 + 15)
    dial.dispatchEvent(key('3'))
    await nextTick()
    expect(model.value).toBe(15 * 60 + 15)
    model.value = null
    await nextTick()
    await wrapper.findAll('[data-part="period"]')[1]!.trigger('click')
    expect(model.value).toBeNull()
    await wrapper.setProps({})
    await wrapper.get('[data-kind="minutes"]').trigger('click')
    dial.dispatchEvent(pointer('pointerdown', ...at(2)))
    await nextTick()
    expect(model.value).toBe(12 * 60 + 10)
    expect(wrapper.find('[data-part="number"][data-inner]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('follows the language of the kit without its own', () => {
    expect(mount(Clock).attributes('data-cycle')).toBe('12')
  })

  it('starts the minutes at midnight when no hour is chosen', async () => {
    const wrapper = mount(Clock, { props: { modelValue: null, view: 'minutes', locale: 'ru' } })
    const dial = dialOf(wrapper)
    dial.dispatchEvent(pointer('pointerdown', ...at(6)))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([30])
    expect(wrapper.get('[data-kind="minutes"]').text()).toBe('--')
  })
})

describe('TimePicker', () => {
  it('opens the dial, writes the picked time and clears it', async () => {
    const time = ref<number | null>(null)
    const wrapper = mount(defineComponent({
      components: { TimePicker, Field },
      setup: () => ({ time }),
      template: '<Field label="At"><TimePicker v-model="time" clearable locale="ru" :step="15" /></Field>',
    }), { attachTo: document.body })
    const input = wrapper.get<HTMLInputElement>('[data-part="input"]')
    expect(input.attributes('placeholder')).toBe('09:30')
    expect(wrapper.find('[data-part="clear"]').exists()).toBe(false)
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    const dial = dialOf(document.body)
    expect(document.activeElement).toBe(dial)
    dial.dispatchEvent(pointer('pointerdown', ...at(10)))
    dial.dispatchEvent(pointer('pointerup', 0, 0))
    await tick()
    dial.dispatchEvent(pointer('pointerdown', ...at(6)))
    dial.dispatchEvent(pointer('pointerup', 0, 0))
    await tick()
    expect(time.value).toBe(10 * 60 + 30)
    expect(input.element.value).toBe('10:30')
    expect(document.querySelector('[data-part="dial"]')).toBeNull()
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    expect(document.querySelector('[data-part="dial"]')?.getAttribute('aria-label')).toBe('Hours')
    await wrapper.get('[data-part="clear"]').trigger('click')
    expect(time.value).toBeNull()
    wrapper.unmount()
  })

  it('takes a typed time, refuses a wrong one and steps with the arrows', async () => {
    const time = ref<number | null>(null)
    const wrapper = mount(defineComponent({
      components: { TimePicker },
      setup: () => ({ time }),
      template: '<TimePicker v-model="time" locale="ru" :min="480" :max="1200" :step="30" />',
    }))
    const input = wrapper.get<HTMLInputElement>('[data-part="input"]')
    await input.setValue('930')
    await input.trigger('keydown', { key: 'Enter' })
    expect(time.value).toBe(570)
    expect(input.element.value).toBe('09:30')
    await input.setValue('7:00')
    await input.trigger('blur')
    expect(time.value).toBe(570)
    expect(wrapper.attributes('data-invalid')).toBeDefined()
    await input.setValue('nope')
    await input.trigger('blur')
    expect(input.attributes('aria-invalid')).toBe('true')
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(time.value).toBe(600)
    await input.setValue('')
    await input.trigger('blur')
    expect(time.value).toBeNull()
    expect(input.attributes('aria-invalid')).toBeUndefined()
  })

  it('keeps the clear button away while disabled and takes its size', () => {
    const wrapper = mount(TimePicker, { props: { modelValue: 600, placeholder: 'Any', clearable: true, disabled: true, invalid: true, required: true, hourCycle: 12, locale: 'en-US' } })
    expect(wrapper.find('[data-part="clear"]').exists()).toBe(false)
    const input = wrapper.get<HTMLInputElement>('[data-part="input"]')
    expect(input.element.value).toBe('10:00 AM')
    expect(input.attributes('aria-required')).toBe('true')
    expect(input.attributes('placeholder')).toBe('Any')
    expect(wrapper.get('[data-part="trigger"]').attributes('disabled')).toBeDefined()
    expect(wrapper.attributes('data-size')).toBe('md')
    expect(mount(TimePicker, { props: { size: 'lg' } }).attributes('data-size')).toBe('lg')
  })
})

describe('TimeRangePicker', () => {
  const mountRange = (from: number | null, to: number | null, extra = '') => {
    const state = { from: ref(from), to: ref(to), picked: vi.fn() }
    const wrapper = mount(defineComponent({
      components: { TimeRangePicker, Field },
      setup: () => state,
      template: `<Field label="Away"><TimeRangePicker v-model:from="from" v-model:to="to" locale="ru" :step="15" ${extra} @pick="picked" /></Field>`,
    }), { attachTo: document.body })
    return { wrapper, ...state }
  }

  it('walks the dial from the start to the end and keeps the length when the start moves', async () => {
    const { wrapper, from, to, picked } = mountRange(9 * 60, 13 * 60)
    expect(wrapper.get('[data-part="duration"]').text()).toBe('4 ч')
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    const tabs = [...document.querySelectorAll<HTMLElement>('[data-part="tab"]')]
    expect(tabs[0]!.getAttribute('aria-pressed')).toBe('true')
    expect(document.querySelector('[data-part="total"]')?.textContent).toBe('4 ч')
    let dial = dialOf(document.body)
    dial.dispatchEvent(pointer('pointerdown', ...at(11)))
    dial.dispatchEvent(pointer('pointerup', 0, 0))
    await tick()
    expect(from.value).toBe(11 * 60)
    expect(to.value).toBe(15 * 60)
    dial.dispatchEvent(key('Enter'))
    await tick()
    expect(tabs[1]!.getAttribute('aria-pressed')).toBe('true')
    dial = dialOf(document.body)
    expect(dial.getAttribute('aria-valuetext')).toBe('15:00')
    dial.dispatchEvent(pointer('pointerdown', ...at(5, 64)))
    dial.dispatchEvent(pointer('pointerup', 0, 0))
    await tick()
    dial.dispatchEvent(key('Enter'))
    await tick()
    expect(to.value).toBe(17 * 60)
    expect(picked).toHaveBeenCalledWith({ from: 11 * 60, to: 17 * 60 })
    expect(document.querySelector('[data-part="dial"]')).toBeNull()
    wrapper.unmount()
  })

  it('keeps a plain midnight below 24:00 and closes without a pick while the start is empty', async () => {
    const { wrapper, from, to, picked } = mountRange(null, null, ':max="23 * 60 + 45"')
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    ;(document.querySelectorAll<HTMLElement>('[data-part="tab"]')[1]!).click()
    await tick()
    const dial = dialOf(document.body)
    dial.dispatchEvent(key('Home'))
    await tick()
    expect(to.value).toBe(0)
    dial.dispatchEvent(key('Enter'))
    await tick()
    dial.dispatchEvent(key('Enter'))
    await tick()
    expect(from.value).toBeNull()
    expect(picked).not.toHaveBeenCalled()
    expect(document.querySelector('[data-part="dial"]')).toBeNull()
    wrapper.unmount()
  })

  it('reaches midnight at the end and opens on the end when only the start is set', async () => {
    const { wrapper, to } = mountRange(20 * 60, null)
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    expect(document.querySelectorAll('[data-part="tab"]')[1]?.getAttribute('aria-pressed')).toBe('true')
    const dial = dialOf(document.body)
    dial.dispatchEvent(pointer('pointerdown', ...at(0, 64)))
    await tick()
    expect(to.value).toBe(24 * 60)
    expect(dial.getAttribute('aria-valuetext')).toBe('00:00')
    dial.dispatchEvent(pointer('pointermove', ...at(7, 64)))
    await tick()
    expect(to.value).toBe(24 * 60)
    ;(document.querySelectorAll<HTMLElement>('[data-part="tab"]')[0]!).click()
    await tick()
    dial.dispatchEvent(pointer('pointerdown', ...at(10, 64)))
    await tick()
    expect(to.value).toBe(24 * 60)
    wrapper.unmount()
  })

  it('takes the times typed into both ends and flags an end before the start', async () => {
    const { wrapper, from, to } = mountRange(null, null, 'hide-duration :max="1320"')
    const [start, end] = wrapper.findAll<HTMLInputElement>('[data-part="input"]')
    await start!.setValue('10')
    await start!.trigger('blur')
    await start!.trigger('keydown', { key: 'Enter' })
    await end!.setValue('9')
    await end!.trigger('blur')
    expect(from.value).toBe(600)
    expect(to.value).toBeNull()
    expect(wrapper.get('.m-time-range-picker').attributes('data-invalid')).toBeDefined()
    await end!.setValue('12')
    await end!.trigger('keydown', { key: 'Enter' })
    expect(to.value).toBe(720)
    await end!.trigger('keydown', { key: 'ArrowUp' })
    expect(to.value).toBe(735)
    await start!.trigger('keydown', { key: 'ArrowDown' })
    expect(from.value).toBe(585)
    expect(wrapper.find('[data-part="duration"]').exists()).toBe(false)
    to.value = 500
    await nextTick()
    expect(wrapper.get('.m-time-range-picker').attributes('data-invalid')).toBeDefined()
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    expect(document.querySelector('[data-part="total"]')).toBeNull()
    expect(document.querySelectorAll('[data-part="tabValue"]')[1]?.textContent).toBe('08:20')
    const dial = dialOf(document.body)
    dial.dispatchEvent(pointer('pointerdown', ...at(11)))
    await tick()
    expect(to.value).toBe(11 * 60 + 45 + 60)
    wrapper.unmount()
  })

  it('shows dashes for an empty end, closes without a pick when the start is unset, and passes the state', async () => {
    const { wrapper, picked } = mountRange(null, null)
    await wrapper.get('[data-part="trigger"]').trigger('click')
    await tick()
    expect(document.querySelectorAll('[data-part="tabValue"]')[0]?.textContent).toBe('--:--')
    ;(document.querySelectorAll<HTMLElement>('[data-part="tab"]')[1]!).click()
    await tick()
    dialOf(document.body).dispatchEvent(key('Enter'))
    await tick()
    dialOf(document.body).dispatchEvent(key('Enter'))
    await tick()
    expect(picked).not.toHaveBeenCalled()
    wrapper.unmount()
    const disabled = mount(TimeRangePicker, { props: { from: 60, to: 120, disabled: true, required: true, size: 'sm', placeholder: '--' } })
    expect(disabled.attributes('data-size')).toBe('sm')
    expect(disabled.get('[data-part="trigger"]').attributes('disabled')).toBeDefined()
    expect(disabled.findAll('[data-part="input"]').every(input => input.attributes('aria-required') === 'true' && input.attributes('placeholder') === '--')).toBe(true)
  })
})
