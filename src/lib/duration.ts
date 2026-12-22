import { remembered } from './remembered.ts'
import { latinDigits } from './dates.ts'

export interface DurationLimits {
  min: number
  max?: number
}

export const HOUR = 60
const HOURS = /^(h|hr|hrs|hour|hours|ч|час|часа|часов|ժ|ժամ)$/u
const MINUTES = /^(m|min|mins|minute|minutes|м|мин|минут|минуты|минута|ր|րոպե)$/u

const DISPLAYS = ['long', 'short', 'narrow'] as const
const COUNTS = [1, 2, 5, 21]
const bare = (word: string) => word.toLowerCase().replace(/[.\s]/gu, '')

const unitWords = remembered((locale) => {
  const words = (unit: 'hour' | 'minute') => new Set(DISPLAYS.flatMap(unitDisplay => COUNTS.map(count => new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay })
    .formatToParts(count)
    .filter(part => part.type === 'unit')
    .map(part => bare(part.value))
    .join(''))).filter(Boolean))
  return { hours: words('hour'), minutes: words('minute') }
})

const number = (text: string) => Number(text.replace(',', '.'))
const whole = (minutes: number) => (Number.isSafeInteger(minutes) ? minutes : null)

export function parseDuration(text: string, locale = 'en'): number | null {
  const typed = latinDigits(text, locale).trim().toLowerCase().replace(/\.$/u, '')
  if (/^\d+$/u.test(typed)) {
    return whole(Number(typed))
  }
  const clock = /^(\d+)[:.](\d{2})$/u.exec(typed)
  if (clock) {
    const minutes = Number(clock[2])
    return minutes < HOUR ? whole(Number(clock[1]) * HOUR + minutes) : null
  }
  const parts = [...typed.matchAll(/(\d+(?:[.,]\d+)?)\s*([\p{L}\p{M}]+(?:\.\s?[\p{L}\p{M}]+)*)\.?/gu)]
  if (!parts.length || parts.map(part => part[0]).join('').replace(/\s/gu, '') !== typed.replace(/\s/gu, '')) {
    return null
  }
  const words = unitWords(locale)
  let total = 0
  for (const [, amount, unit] of parts) {
    const word = bare(unit as string)
    if (HOURS.test(word) || words.hours.has(word)) {
      total += number(amount as string) * HOUR
    }
    else if (MINUTES.test(word) || words.minutes.has(word)) {
      total += number(amount as string)
    }
    else {
      return null
    }
  }
  return whole(Math.round(total))
}

export const clampDuration = (minutes: number, limits: DurationLimits) => Math.min(limits.max ?? Number.POSITIVE_INFINITY, Math.max(limits.min, minutes))
