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

export function today(): IsoDate {
  const now = new Date()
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

const SAMPLE = new Date(Date.UTC(2006, 10, 22))

const numerics = new Map<string, Intl.DateTimeFormat>()

function numeric(locale: string): Intl.DateTimeFormat {
  let format = numerics.get(locale)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC', calendar: 'gregory' })
    numerics.set(locale, format)
  }
  return format
}

const DIRECTION_MARKS = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g
const SEPARATORS = new Map<string, RegExp>()
const DIGITS = new Map<string, Map<string, string>>()

export function latinDigits(text: string, locale: string): string {
  const digits = digitsOf(locale)
  return [...text].map(char => digits.get(char) ?? char).join('')
}

function digitsOf(locale: string): Map<string, string> {
  let digits = DIGITS.get(locale)
  if (!digits) {
    const plain = new Intl.NumberFormat(locale, { useGrouping: false })
    digits = new Map(Array.from({ length: 10 }, (_, digit) => [plain.format(digit), String(digit)]))
    DIGITS.set(locale, digits)
  }
  return digits
}

function separatorsOf(locale: string): RegExp {
  let shape = SEPARATORS.get(locale)
  if (!shape) {
    const literal = numeric(locale).formatToParts(SAMPLE).filter(p => p.type === 'literal').map(p => p.value.replace(DIRECTION_MARKS, '')).join('')
    const marks = [...new Set([...literal, '.', '/', '-'])].filter(char => !/\s/.test(char)).map(char => char.replace(/[\\\]^-]/g, '\\$&')).join('')
    shape = new RegExp(`^(\\d+)[\\s${marks}]+(\\d+)[\\s${marks}]+(\\d+)[\\s${marks}]*$`)
    SEPARATORS.set(locale, shape)
  }
  return shape
}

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
