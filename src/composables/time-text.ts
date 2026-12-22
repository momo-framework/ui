import { computed, ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { blockedBy, DAY, formatTime, lastMinute, parseTime, snapStep, steadyStep, walk } from '../lib/times.ts'
import type { DayMinute, DraftProblem, HourCycle, TimeLimits } from '../lib/times.ts'

export function useTimeText(
  model: Ref<DayMinute | null>,
  options: { cycle: MaybeRefOrGetter<HourCycle>, locale: MaybeRefOrGetter<string>, step: MaybeRefOrGetter<number>, limits: () => TimeLimits },
) {
  const text = ref('')
  const problem = ref<DraftProblem | null>(null)
  const wrong = computed(() => problem.value !== null)
  const show = (minute: DayMinute) => formatTime(minute, toValue(options.cycle), toValue(options.locale))
  const example = computed(() => show(9 * 60 + 30))

  function restore(): void {
    text.value = model.value === null ? '' : show(model.value)
    problem.value = null
  }

  watch([model, () => toValue(options.cycle), () => toValue(options.locale)], restore, { immediate: true })

  function read(typed: string): DayMinute | null {
    if (model.value !== null && typed === show(model.value)) {
      return model.value
    }
    const minute = parseTime(typed, toValue(options.locale))
    const limits = options.limits()
    return minute === 0 && blockedBy(limits, minute) && lastMinute(limits) === DAY ? DAY : minute
  }

  function commit(): void {
    const typed = text.value.trim()
    if (typed === '') {
      problem.value = null
      model.value = null
      return
    }
    const minute = read(typed)
    const limits = options.limits()
    if (minute === null || blockedBy(limits, minute) || minute > lastMinute(limits)) {
      problem.value = minute === null ? 'format' : 'range'
      return
    }
    problem.value = null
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
    const unit = event.shiftKey ? 60 : steadyStep(toValue(options.step))
    const end = lastMinute(limits)
    const start = model.value === null ? (direction > 0 ? limits.min ?? 0 : Math.min(limits.max ?? end, end)) : snapStep(model.value, unit, direction)
    const next = walk(limits, start, direction * unit, end)
    if (next !== null) {
      model.value = next
    }
  }

  return { text, problem, wrong, example, commit, nudge, restore }
}
