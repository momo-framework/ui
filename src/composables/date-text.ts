import { computed, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { formatNumeric, parseDate } from '../lib/dates.ts'
import type { IsoDate } from '../lib/dates.ts'

export type DateProblem = 'format' | 'range'

export function useDateText(model: Ref<IsoDate | null>, lang: Readonly<Ref<string>>, outside: (date: IsoDate) => boolean) {
  const text = ref('')
  const unread = ref(false)
  const typedOutside = ref(false)

  const problem = computed<DateProblem | null>(() => {
    if (unread.value) {
      return 'format'
    }
    return typedOutside.value || (model.value !== null && outside(model.value)) ? 'range' : null
  })

  function restore(): void {
    text.value = model.value ? formatNumeric(model.value, lang.value) : ''
    unread.value = false
    typedOutside.value = false
  }

  watch([model, lang], restore, { immediate: true })

  function commit(): void {
    const typed = text.value.trim()
    if (typed === '') {
      model.value = null
      restore()
      return
    }
    const date = parseDate(typed, lang.value)
    unread.value = !date
    typedOutside.value = !!date && outside(date)
    if (!date || typedOutside.value) {
      return
    }
    model.value = date
    text.value = formatNumeric(date, lang.value)
  }

  return { text, problem, restore, commit }
}
