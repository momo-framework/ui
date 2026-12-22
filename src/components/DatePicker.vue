<script setup lang="ts">
import { computed, ref } from 'vue'
import { inheritFieldSize, useDraft, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { useLang } from '../composables/locale.ts'
import { useT } from '../config.ts'
import { sampleDate } from '../composables/dates.ts'
import { useDateText } from '../composables/date-text.ts'
import type { IsoDate } from '../composables/dates.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Calendar from './Calendar.vue'
import Icon from './Icon.vue'
import Popover from './Popover.vue'
import SystemGlyph from './SystemGlyph.vue'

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

const emit = defineEmits<{ validity: [valid: boolean] }>()

const part = usePart('date-picker', props)
const field = useField(props)
const ui = useDefaults('DatePicker', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const open = ref(false)
const lang = useLang(props)
const example = computed(() => sampleDate(lang.value))

function outside(date: IsoDate): boolean {
  return (!!props.min && date < props.min) || (!!props.max && date > props.max) || (props.unavailable?.(date) ?? false)
}

const { text, problem, restore, commit } = useDateText(model, lang, outside)
const flagged = computed(() => field.invalid.value || problem.value !== null)
useDraft(() => (problem.value === 'format' ? t('date_format', { pattern: example.value }) : problem.value && t('out_of_range')), restore, valid => emit('validity', valid))

function picked(close: () => void): void {
  restore()
  close()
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
        <SystemGlyph name="clear" />
      </button>
      <Popover v-model:open="open" :title="t('choose_date')" :unstyled="part.unstyled.value">
        <template #trigger="{ props: trigger }">
          <button v-bind="{ ...trigger, ...part('trigger') }" type="button" :aria-label="t('choose_date')" :disabled="field.disabled.value">
            <Icon v-bind="part('icon')" :name="ICON.calendar" />
          </button>
        </template>
        <template #default="{ close }">
          <Calendar v-model="model" :unstyled="part.unstyled.value" :min="min" :max="max" :first-day="firstDay" :locale="locale" :unavailable="unavailable" :start-view="startView" autofocus @pick="picked(close)" />
        </template>
      </Popover>
    </span>
  </div>
</template>
