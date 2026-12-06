export type IsoDate = string

export function toIso(date: Date): IsoDate {
  return date.toISOString().slice(0, 10)
}

export function fromIso(value: IsoDate): Date {
  return new Date(`${value}T00:00:00Z`)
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
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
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

function numeric(locale: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
}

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
  const groups = text.match(/\d+/g)
  if (!groups || groups.length !== 3) {
    return null
  }
  const order = dateOrder(locale)
  const value: Record<DatePart, number> = { day: 0, month: 0, year: 0 }
  order.forEach((part, i) => {
    value[part] = Number(groups[i])
  })
  if (groups[order.indexOf('year')]?.length !== 4) {
    return null
  }
  const date = new Date(Date.UTC(value.year, value.month - 1, value.day))
  if (date.getUTCFullYear() !== value.year || date.getUTCMonth() !== value.month - 1 || date.getUTCDate() !== value.day) {
    return null
  }
  return toIso(date)
}
