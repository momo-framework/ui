import { remembered } from './remembered.ts'

export type IsoDate = string

export function toIso(date: Date): IsoDate {
  return date.toISOString().slice(0, 10)
}

export function fromIso(value: IsoDate): Date {
  return new Date(`${value}T00:00:00Z`)
}

export function utcDate(year: number, month: number, day: number): Date {
  const date = new Date(Date.UTC(2000, month, day))
  date.setUTCFullYear(year, month, day)
  return date
}

export function today(timeZone?: string | null): IsoDate {
  const now = new Date()
  if (timeZone) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(part => [part.type, part.value]))
    return `${parts.year}-${parts.month}-${parts.day}`
  }
  return toIso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())))
}

export function addDays(value: IsoDate, days: number): IsoDate {
  const date = fromIso(value)
  date.setUTCDate(date.getUTCDate() + days)
  return toIso(date)
}

export function addMonths(value: IsoDate, months: number): IsoDate {
  const date = fromIso(value)
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + months)
  const last = utcDate(date.getUTCFullYear(), date.getUTCMonth() + 1, 0).getUTCDate()
  date.setUTCDate(Math.min(day, last))
  return toIso(date)
}

export function monthGrid(month: IsoDate, firstDay: number): IsoDate[][] {
  const first = fromIso(`${month.slice(0, 7)}-01`)
  const shift = (first.getUTCDay() - firstDay + 7) % 7
  const start = addDays(toIso(first), -shift)
  return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)))
}

export function clamp(value: IsoDate, min?: IsoDate, max?: IsoDate): IsoDate {
  if (min && value < min) {
    return min
  }
  if (max && value > max) {
    return max
  }
  return value
}

type WeekAware = Intl.Locale & { getWeekInfo?: () => { firstDay: number }, weekInfo?: { firstDay: number } }

export function firstDayOf(locale: string): number {
  try {
    const info = new Intl.Locale(locale) as WeekAware
    const day = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay
    return day === undefined ? 1 : day % 7
  }
  catch {
    return 1
  }
}

export type DatePart = 'day' | 'month' | 'year'

const LABELS = {
  title: { month: 'long', year: 'numeric' },
  weekday: { weekday: 'short' },
  weekdayLong: { weekday: 'long' },
  month: { month: 'short' },
  full: { dateStyle: 'full' },
} satisfies Record<string, Intl.DateTimeFormatOptions>

export type DateLabel = keyof typeof LABELS

const labels = remembered((key) => {
  const [locale, kind] = key.split('|') as [string, DateLabel]
  return new Intl.DateTimeFormat(locale, { ...LABELS[kind], timeZone: 'UTC', calendar: 'gregory' })
})

export function dateLabel(value: IsoDate, locale: string, kind: DateLabel): string {
  return labels(`${locale}|${kind}`).format(fromIso(value))
}

const SAMPLE = new Date(Date.UTC(2006, 10, 22))

const numeric = remembered(locale => new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC', calendar: 'gregory' }))

const DIRECTION_MARKS = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g

const digitsOf = remembered((locale) => {
  const plain = new Intl.NumberFormat(locale, { useGrouping: false })
  return new Map(Array.from({ length: 10 }, (_, digit) => [plain.format(digit), String(digit)]))
})

export function latinDigits(text: string, locale: string): string {
  const digits = digitsOf(locale)
  return [...text].map(char => digits.get(char) ?? char).join('')
}

const separatorsOf = remembered((locale) => {
  const literal = numeric(locale).formatToParts(SAMPLE).filter(p => p.type === 'literal').map(p => p.value.replace(DIRECTION_MARKS, '')).join('')
  const marks = [...new Set([...literal, '.', '/', '-'])].filter(char => !/\s/.test(char)).map(char => char.replace(/[\\\]^-]/g, '\\$&')).join('')
  return new RegExp(`^(\\d+)[\\s${marks}]+(\\d+)[\\s${marks}]+(\\d+)[\\s${marks}]*$`)
})

const MAX_YEAR = 9999

export function dateOrder(locale: string): DatePart[] {
  return numeric(locale).formatToParts(SAMPLE).map(p => p.type).filter((type): type is DatePart => type === 'day' || type === 'month' || type === 'year')
}

export function formatNumeric(value: IsoDate, locale: string): string {
  return numeric(locale).format(fromIso(value))
}

export function sampleDate(locale: string): string {
  return numeric(locale).format(SAMPLE)
}

export function parseDate(text: string, locale: string): IsoDate | null {
  const plain = latinDigits(text.replace(DIRECTION_MARKS, '').trim(), locale)
  const groups = separatorsOf(locale).exec(plain)?.slice(1)
  if (!groups) {
    return null
  }
  const order = dateOrder(locale)
  const value: Record<DatePart, number> = { day: 0, month: 0, year: 0 }
  order.forEach((part, i) => {
    value[part] = Number(groups[i])
  })
  if (groups[order.indexOf('year')]?.length !== 4 || value.year < 1 || value.year > MAX_YEAR) {
    return null
  }
  const date = utcDate(value.year, value.month - 1, value.day)
  if (date.getUTCFullYear() !== value.year || date.getUTCMonth() !== value.month - 1 || date.getUTCDate() !== value.day) {
    return null
  }
  return toIso(date)
}
