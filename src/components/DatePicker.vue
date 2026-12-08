<script setup lang="ts">
import { computed, ref, watch } from 'vue'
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

const props = withDefaults(defineProps<{
  min?: IsoDate
  max?: IsoDate
  firstDay?: number
  locale?: string
  unavailable?: (date: IsoDate) => boolean
  startView?: 'days' | 'years'
  placeholder?: string
  clearable?: boolean
  size?: ControlSize
  id?: string
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'end' | 'input' | 'trigger' | 'icon' | 'clear'>
  unstyled?: boolean
}>(), { firstDay: undefined, startView: 'days', clearable: false, size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<IsoDate | null>({ default: null })

const part = usePart('date-picker', props)
const field = useField(props)
const ui = useDefaults('DatePicker', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const open = ref(false)
const lang = useLang(props)
const example = computed(() => sampleDate(lang.value))
const text = ref('')
const wrong = ref(false)
const flagged = computed(() => field.invalid.value || wrong.value)

watch([model, lang], () => {
  text.value = model.value ? formatNumeric(model.value, lang.value) : ''
  wrong.value = false
}, { immediate: true })

function outside(date: IsoDate): boolean {
  return (!!props.min && date < props.min) || (!!props.max && date > props.max) || (props.unavailable?.(date) ?? false)
}

function commit(): void {
  const typed = text.value.trim()
  if (typed === '') {
    wrong.value = false
    model.value = null
    return
  }
  const date = parseDate(typed, lang.value)
  if (!date || outside(date)) {
    wrong.value = true
    return
  }
  wrong.value = false
  model.value = date
  text.value = formatNumeric(date, lang.value)
}
</script>

<template>
  <div v-bind="part('root', { size: ui.size, invalid: flagged, disabled: field.disabled.value, filled: !!model })">
    <input
      :id="field.id.value"
      v-model="text"
      v-bind="part('input')"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      :placeholder="placeholder ?? example"
      :title="t('date_format', { pattern: example })"
      :disabled="field.disabled.value"
      :aria-describedby="field.describedBy.value"
      :aria-invalid="flagged ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      @blur="commit"
      @keydown.enter.prevent="commit"
    />
    <span v-bind="part('end')">
      <button v-if="clearable && model && !field.disabled.value" v-bind="part('clear')" type="button" :aria-label="t('clear')" @click="model = null">
        <Icon :name="ICON.x" />
      </button>
      <Popover v-model:open="open" :title="t('choose_date')">
        <template #trigger="{ props: trigger }">
          <button v-bind="{ ...trigger, ...part('trigger') }" type="button" :aria-label="t('choose_date')" :disabled="field.disabled.value">
            <Icon v-bind="part('icon')" :name="ICON.calendar" />
          </button>
        </template>
        <template #default="{ close }">
          <Calendar v-model="model" :min="min" :max="max" :first-day="firstDay" :locale="locale" :unavailable="unavailable" :start-view="startView" autofocus @pick="close()" />
        </template>
      </Popover>
    </span>
  </div>
</template>
