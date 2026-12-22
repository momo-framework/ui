import { computed, ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { clampDuration, HOUR, parseDuration } from '../lib/duration.ts'
import type { DurationLimits } from '../lib/duration.ts'
import { formatDuration, steadyStep } from '../lib/times.ts'
import type { DraftProblem } from '../lib/times.ts'
import { useConfig } from '../state/kit.ts'

export function useDurationText(model: Ref<number | null>, options: { step: MaybeRefOrGetter<number>, locale: MaybeRefOrGetter<string>, limits: () => DurationLimits }) {
  const config = useConfig()
  const show = (minutes: number) => formatDuration(minutes, toValue(options.locale), config.i18n.catalogs)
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
    if (minutes === null || minutes !== clampDuration(minutes, limits)) {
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
    model.value = clampDuration(snapped, options.limits())
  }

  return { text, problem, wrong, example, commit, nudge, restore, show }
}
