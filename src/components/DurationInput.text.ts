import { computed, ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { formatDuration } from '../composables/times.ts'

export interface DurationLimits {
  min: number
  max?: number
}

const HOUR = 60
const HOURS = /^(h|hr|hrs|hour|hours|ч|час|часа|часов|ժ|ժամ)$/u
const MINUTES = /^(m|min|mins|minute|minutes|м|мин|минут|минуты|минута|ր|րոպե)$/u

const number = (text: string) => Number(text.replace(',', '.'))

export function parseDuration(text: string): number | null {
  const typed = text.trim().toLowerCase().replace(/\.$/u, '')
  if (/^\d+$/u.test(typed)) {
    return Number(typed)
  }
  const clock = /^(\d+)[:.](\d{2})$/u.exec(typed)
  if (clock) {
    const minutes = Number(clock[2])
    return minutes < HOUR ? Number(clock[1]) * HOUR + minutes : null
  }
  const parts = [...typed.matchAll(/(\d+(?:[.,]\d+)?)\s*([\p{L}]+)\.?/gu)]
  if (!parts.length || parts.map(part => part[0]).join('').replace(/\s/gu, '') !== typed.replace(/\s/gu, '')) {
    return null
  }
  let total = 0
  for (const [, amount, unit] of parts) {
    if (HOURS.test(unit as string)) {
      total += number(amount as string) * HOUR
    }
    else if (MINUTES.test(unit as string)) {
      total += number(amount as string)
    }
    else {
      return null
    }
  }
  return Math.round(total)
}

const clamp = (minutes: number, limits: DurationLimits) => Math.min(limits.max ?? Number.POSITIVE_INFINITY, Math.max(limits.min, minutes))

export function useDurationText(model: Ref<number | null>, options: { step: MaybeRefOrGetter<number>, locale: MaybeRefOrGetter<string>, limits: () => DurationLimits }) {
  const show = (minutes: number) => formatDuration(minutes, toValue(options.locale))
  const text = ref('')
  const wrong = ref(false)
  const example = computed(() => show(90))

  watch([model, example], () => {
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
    const minutes = parseDuration(typed)
    const limits = options.limits()
    if (minutes === null || minutes !== clamp(minutes, limits)) {
      wrong.value = true
      return
    }
    wrong.value = false
    model.value = minutes
    text.value = show(minutes)
  }

  function nudge(event: KeyboardEvent): void {
    const direction = ({ ArrowUp: 1, ArrowDown: -1 } as Record<string, number>)[event.key]
    if (!direction) {
      return
    }
    event.preventDefault()
    const unit = event.shiftKey ? HOUR : toValue(options.step)
    const from = model.value ?? 0
    const snapped = direction > 0 ? Math.floor(from / unit) * unit + unit : Math.ceil(from / unit) * unit - unit
    model.value = clamp(snapped, options.limits())
  }

  return { text, wrong, example, commit, nudge, show }
}
