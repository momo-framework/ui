<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { useLang } from '../composables/locale.ts'
import { useT } from '../config.ts'
import { formatNumeric, parseDate, sampleDate } from '../composables/dates.ts'
import type { IsoDate } from '../composables/dates.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import { ICON } from '../icons/lucide.ts'
import Calendar from './Calendar.vue'
import Icon from './Icon.vue'
import Popover from './Popover.vue'

type End = 'from' | 'to'

const props = withDefaults(defineProps<{
  min?: IsoDate
  max?: IsoDate
  firstDay?: number
  locale?: string
  unavailable?: (date: IsoDate) => boolean
  placeholder?: string
  clearable?: boolean
  size?: ControlSize
  id?: string
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'end' | 'input' | 'separator' | 'trigger' | 'icon' | 'clear'>
  unstyled?: boolean
}>(), { firstDay: undefined, clearable: false, size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const from = defineModel<IsoDate | null>('from', { default: null })
const to = defineModel<IsoDate | null>('to', { default: null })

const emit = defineEmits<{ pick: [range: { from: IsoDate, to: IsoDate }] }>()

const part = usePart('date-range-picker', props)
const field = useField(props)
const ui = useDefaults('DateRangePicker', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const open = ref(false)
const lang = useLang(props)
const example = computed(() => sampleDate(lang.value))
const texts = { from: ref(''), to: ref('') }
const wrong = { from: ref(false), to: ref(false) }
const models: Record<End, Ref<IsoDate | null>> = { from, to }

const reversed = computed(() => from.value !== null && to.value !== null && to.value < from.value)
const flagged = computed(() => field.invalid.value || wrong.from.value || wrong.to.value || reversed.value)

watch([from, to, lang], () => {
  for (const end of ['from', 'to'] as End[]) {
    const value = models[end].value
    texts[end].value = value ? formatNumeric(value, lang.value) : ''
    wrong[end].value = false
  }
}, { immediate: true })

function outside(date: IsoDate): boolean {
  return (!!props.min && date < props.min) || (!!props.max && date > props.max) || (props.unavailable?.(date) ?? false)
}

function commit(end: End): void {
  const typed = texts[end].value.trim()
  if (typed === '') {
    wrong[end].value = false
    models[end].value = null
    return
  }
  const date = parseDate(typed, lang.value)
  if (!date || outside(date)) {
    wrong[end].value = true
    return
  }
  wrong[end].value = false
  models[end].value = date
  texts[end].value = formatNumeric(date, lang.value)
}

function picked(date: IsoDate, close: () => void): void {
  if (from.value === null || to.value !== null || date < from.value) {
    from.value = date
    to.value = null
    return
  }
  to.value = date
  emit('pick', { from: from.value, to: date })
  close()
}

const inputAttrs = (end: End) => ({
  ...part('input', { end }),
  'type': 'text',
  'inputmode': 'numeric' as const,
  'autocomplete': 'off',
  'placeholder': props.placeholder ?? example.value,
  'title': t('date_format', { pattern: example.value }),
  'disabled': field.disabled.value,
  'aria-label': t(end === 'from' ? 'time_start' : 'time_end'),
  'aria-describedby': field.describedBy.value,
  'aria-invalid': flagged.value ? true : undefined,
  'aria-required': field.required.value ? true : undefined,
})

function clear(): void {
  from.value = null
  to.value = null
}
</script>

<template>
  <div v-bind="part('root', { size: ui.size, invalid: flagged, disabled: field.disabled.value, filled: from !== null && to !== null })">
    <input :id="field.id.value" v-model="texts.from.value" v-bind="inputAttrs('from')" @blur="commit('from')" @keydown.enter.prevent="commit('from')" />
    <span v-bind="part('separator')" aria-hidden="true">–</span>
    <input v-model="texts.to.value" v-bind="inputAttrs('to')" @blur="commit('to')" @keydown.enter.prevent="commit('to')" />
    <span v-bind="part('end')">
      <button v-if="clearable && (from || to) && !field.disabled.value" v-bind="part('clear')" type="button" :aria-label="t('clear')" @click="clear">
        <Icon :name="ICON.x" />
      </button>
      <Popover v-model:open="open" :title="t('choose_dates')">
        <template #trigger="{ props: trigger }">
          <button v-bind="{ ...trigger, ...part('trigger') }" type="button" :aria-label="t('choose_dates')" :disabled="field.disabled.value">
            <Icon v-bind="part('icon')" :name="ICON.calendar" />
          </button>
        </template>
        <template #default="{ close }">
          <Calendar
            :range="{ from, to }"
            :min="min"
            :max="max"
            :first-day="firstDay"
            :locale="locale"
            :unavailable="unavailable"
            :label="t('choose_dates')"
            autofocus
            @pick="picked($event, close)"
          />
        </template>
      </Popover>
    </span>
  </div>
</template>
