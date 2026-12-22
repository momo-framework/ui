import { computed, ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { formatDuration, steadyStep } from '../composables/times.ts'
import { remembered } from '../composables/remembered.ts'
import { latinDigits } from '../composables/dates.ts'
import type { DraftProblem } from '../composables/times.ts'

export interface DurationLimits {
  min: number
  max?: number
}

const HOUR = 60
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

const clamp = (minutes: number, limits: DurationLimits) => Math.min(limits.max ?? Number.POSITIVE_INFINITY, Math.max(limits.min, minutes))

export function useDurationText(model: Ref<number | null>, options: { step: MaybeRefOrGetter<number>, locale: MaybeRefOrGetter<string>, limits: () => DurationLimits }) {
  const show = (minutes: number) => formatDuration(minutes, toValue(options.locale))
  const text = ref('')
  const problem = ref<DraftProblem | null>(null)
  const wrong = computed(() => problem.value !== null)
  const example = computed(() => show(90))

  function restore(): void {
    text.value = model.value === null ? '' : show(model.value)
    problem.value = null
  }

  watch([model, example], restore, { immediate: true })

  function commit(): void {
    const typed = text.value.trim()
    if (typed === '') {
      problem.value = null
      model.value = null
      return
    }
    const minutes = parseDuration(typed, toValue(options.locale))
    const limits = options.limits()
    if (minutes === null || minutes !== clamp(minutes, limits)) {
      problem.value = minutes === null ? 'format' : 'range'
      return
    }
    problem.value = null
    model.value = minutes
    text.value = show(minutes)
  }

  function nudge(event: KeyboardEvent): void {
    const direction = ({ ArrowUp: 1, ArrowDown: -1 } as Record<string, number>)[event.key]
    if (!direction) {
      return
    }
    event.preventDefault()
    const unit = event.shiftKey ? HOUR : steadyStep(toValue(options.step))
    const from = model.value ?? 0
    const snapped = direction > 0 ? Math.floor(from / unit) * unit + unit : Math.ceil(from / unit) * unit - unit
    model.value = clamp(snapped, options.limits())
  }

  return { text, problem, wrong, example, commit, nudge, restore, show }
}
