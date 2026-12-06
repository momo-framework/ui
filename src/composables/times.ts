import { wordsIn } from '../i18n.ts'
import { computed, ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'

export type DayMinute = number
export type HourCycle = 12 | 24

export const DAY = 24 * 60

const pad = (n: number) => String(n).padStart(2, '0')

export function hourCycleOf(locale: string): HourCycle {
  const cycle = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle
  return cycle === 'h11' || cycle === 'h12' ? 12 : 24
}

export function periodsOf(locale: string): [string, string] {
  const label = (hour: number) => new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
    .formatToParts(new Date(Date.UTC(2000, 0, 1, hour)))
    .find(part => part.type === 'dayPeriod')?.value ?? (hour < 12 ? 'AM' : 'PM')
  return [label(9), label(15)]
}

export function formatTime(minute: DayMinute, cycle: HourCycle = 24, locale = 'en'): string {
  if (cycle === 24) {
    return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`
  }
  const [am, pm] = periodsOf(locale)
  const hour = Math.floor(minute / 60) % 24
  return `${hour % 12 || 12}:${pad(minute % 60)} ${hour < 12 ? am : pm}`
}

function periodIn(text: string, locale: string): 'am' | 'pm' | null {
  const bare = text.toLowerCase().replace(/[\s.]+/g, '')
  const [am, pm] = periodsOf(locale).map(label => label.toLowerCase().replace(/[\s.]+/g, ''))
  if (bare.includes(pm as string) || /\dp(m)?$/.test(bare)) {
    return 'pm'
  }
  if (bare.includes(am as string) || /\da(m)?$/.test(bare)) {
    return 'am'
  }
  return null
}

export function parseTime(text: string, locale = 'en'): DayMinute | null {
  const groups = text.match(/\d+/g)
  if (!groups || groups.length > 2) {
    return null
  }
  const digits = groups.join('')
  let hour: number
  let minute: number
  if (groups.length === 2) {
    hour = Number(groups[0])
    minute = Number(groups[1])
  }
  else if (digits.length <= 2) {
    hour = Number(digits)
    minute = 0
  }
  else if (digits.length <= 4) {
    hour = Number(digits.slice(0, -2))
    minute = Number(digits.slice(-2))
  }
  else {
    return null
  }
  const period = periodIn(text, locale)
  if (period) {
    if (hour < 1 || hour > 12) {
      return null
    }
    hour = (hour % 12) + (period === 'pm' ? 12 : 0)
  }
  if (minute > 59 || hour > 24 || (hour === 24 && minute > 0)) {
    return null
  }
  return hour * 60 + minute
}

export function formatDuration(minutes: number, locale = 'en'): string {
  const unit = (value: number, name: 'hour' | 'minute') => wordsIn(locale, `duration_${name}`, { n: new Intl.NumberFormat(locale).format(value) })
    ?? new Intl.NumberFormat(locale, { style: 'unit', unit: name, unitDisplay: 'short' }).format(value)
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours ? unit(hours, 'hour') : '', rest || !hours ? unit(rest, 'minute') : ''].filter(Boolean).join(' ')
}

export interface TimeLimits {
  min?: DayMinute
  max?: DayMinute
  unavailable?: (minute: DayMinute) => boolean
}

export function blockedBy(limits: TimeLimits, minute: DayMinute): boolean {
  return (limits.min !== undefined && minute < limits.min) || (limits.max !== undefined && minute > limits.max) || (limits.unavailable?.(minute) ?? false)
}

export function walk(limits: TimeLimits, start: DayMinute, by: number, end = DAY - 1): DayMinute | null {
  for (let next = start; next >= 0 && next <= end; next += by) {
    if (!blockedBy(limits, next)) {
      return next
    }
  }
  return null
}

export function snapStep(minute: DayMinute, unit: number, direction: number): DayMinute {
  return direction > 0 ? Math.floor(minute / unit) * unit + unit : Math.ceil(minute / unit) * unit - unit
}

export function lastMinute(limits: TimeLimits): DayMinute {
  return limits.max !== undefined && limits.max >= DAY ? DAY : DAY - 1
}

export function useTimeText(
  model: Ref<DayMinute | null>,
  options: { cycle: MaybeRefOrGetter<HourCycle>, locale: MaybeRefOrGetter<string>, step: MaybeRefOrGetter<number>, limits: () => TimeLimits },
) {
  const text = ref('')
  const wrong = ref(false)
  const show = (minute: DayMinute) => formatTime(minute, toValue(options.cycle), toValue(options.locale))
  const example = computed(() => show(9 * 60 + 30))

  watch([model, () => toValue(options.cycle), () => toValue(options.locale)], () => {
    text.value = model.value === null ? '' : show(model.value)
    wrong.value = false
  }, { immediate: true })

  function commit(): void {
    const typed = text.value.trim()
    if (typed === '') {
      wrong.value = false
      model.value = null
      return
    }
    const minute = parseTime(typed, toValue(options.locale))
    if (minute === null || blockedBy(options.limits(), minute)) {
      wrong.value = true
      return
    }
    wrong.value = false
    model.value = minute
    text.value = show(minute)
  }

  function nudge(event: KeyboardEvent): void {
    const direction = ({ ArrowUp: 1, ArrowDown: -1 } as Record<string, number>)[event.key]
    if (!direction) {
      return
    }
    event.preventDefault()
    const limits = options.limits()
    const unit = event.shiftKey ? 60 : toValue(options.step)
    const end = lastMinute(limits)
    const start = model.value === null ? (direction > 0 ? limits.min ?? 0 : Math.min(limits.max ?? end, end)) : snapStep(model.value, unit, direction)
    const next = walk(limits, start, direction * unit, end)
    if (next !== null) {
      model.value = next
    }
  }

  return { text, wrong, example, commit, nudge }
}
