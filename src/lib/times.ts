import { wordsIn } from './messages.ts'
import type { Catalogs } from './messages.ts'
import { remembered } from './remembered.ts'

export type DayMinute = number
export type HourCycle = 12 | 24
export type DraftProblem = 'format' | 'range'

export const DAY = 24 * 60

const pad = (n: number) => String(n).padStart(2, '0')

const cycles = remembered((locale) => {
  const cycle = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle
  return cycle === 'h11' || cycle === 'h12' ? 12 as const : 24 as const
})

export function hourCycleOf(locale: string): HourCycle {
  return cycles(locale)
}

const periods = remembered((locale): [string, string] => {
  const format = new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
  const label = (hour: number) => format.formatToParts(new Date(Date.UTC(2000, 0, 1, hour))).find(part => part.type === 'dayPeriod')?.value ?? (hour < 12 ? 'AM' : 'PM')
  return [label(9), label(15)]
})

export function periodsOf(locale: string): [string, string] {
  return periods(locale)
}

export function formatTime(minute: DayMinute, cycle: HourCycle = 24, locale = 'en'): string {
  if (cycle === 24) {
    return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`
  }
  const [am, pm] = periodsOf(locale)
  const hour = Math.floor(minute / 60) % 24
  return `${hour % 12 || 12}:${pad(minute % 60)} ${hour < 12 ? am : pm}`
}

const plain = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[\s\u200e\u200f\u061c.]/g, '')

function periodWords(locale: string): [string, 'am' | 'pm'][] {
  const [am, pm] = periodsOf(locale).map(plain) as [string, string]
  const words: [string, 'am' | 'pm'][] = [[am, 'am'], [pm, 'pm'], ['am', 'am'], ['pm', 'pm'], ['a', 'am'], ['p', 'pm']]
  return words.sort(([a], [b]) => b.length - a.length)
}

function splitPeriod(text: string, locale: string): { clock: string, period: 'am' | 'pm' | null } {
  const typed = text.normalize('NFKC').toLowerCase().trim()
  const [, before = '', clock = '', after = ''] = /^(\D*)(\d(?:.*\d)?)(\D*)$/su.exec(typed) ?? []
  const [head, tail] = [plain(before), plain(after)]
  if (!head && !tail) {
    return { clock: before.trim() || after.trim() ? '' : clock, period: null }
  }
  const period = head && tail ? undefined : periodWords(locale).find(([word]) => word === (head || tail))?.[1]
  return { clock: period ? clock : '', period: period ?? null }
}

export function parseTime(text: string, locale = 'en'): DayMinute | null {
  const { clock, period } = splitPeriod(text, locale)
  const digits = /^(\d{1,2})(?:(?:\s*[:.]\s*|\s+)(\d{1,2})|(\d{2}))?$/u.exec(clock)
  if (!digits) {
    return null
  }
  let hour = Number(digits[1])
  const minute = Number(digits[2] ?? digits[3] ?? 0)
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

const numbers = remembered(locale => new Intl.NumberFormat(locale))
const units = remembered((key) => {
  const [locale, unit] = key.split('|') as [string, string]
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' })
})

export function formatDuration(minutes: number, locale = 'en', catalogs?: Catalogs): string {
  const unit = (value: number, name: 'hour' | 'minute') => wordsIn(locale, `duration_${name}`, { n: numbers(locale).format(value) }, catalogs)
    ?? units(`${locale}|${name}`).format(value)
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

export function steadyStep(step: number, fallback = 5): number {
  return Number.isFinite(step) && step >= 0.5 ? Math.max(1, Math.round(step)) : fallback
}

export function snapStep(minute: DayMinute, unit: number, direction: number): DayMinute {
  return direction > 0 ? Math.floor(minute / unit) * unit + unit : Math.ceil(minute / unit) * unit - unit
}

export function lastMinute(limits: TimeLimits): DayMinute {
  return limits.max !== undefined && limits.max >= DAY ? DAY : DAY - 1
}
