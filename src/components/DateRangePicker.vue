<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Ref } from 'vue'
import { inheritFieldSize, useDraft, useField } from '../state/field.ts'
import { useDefaults } from '../state/defaults.ts'
import { useRangeModel } from '../state/range.ts'
import type { Range } from '../state/range.ts'
import type { ControlSize } from '../scale.ts'
import { useLang } from '../state/locale.ts'
import { useT } from '../state/kit.ts'
import { sampleDate } from '../lib/dates.ts'
import { useDateText } from '../composables/date-text.ts'
import type { IsoDate } from '../lib/dates.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Calendar from './Calendar.vue'
import Icon from './Icon.vue'
import Popover from './Popover.vue'
import SystemGlyph from './SystemGlyph.vue'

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

const fromModel = defineModel<IsoDate | null>('from', { default: null })
const toModel = defineModel<IsoDate | null>('to', { default: null })
const rangeModel = defineModel<Range<IsoDate> | null>('range')
const { from, to, set } = useRangeModel(fromModel, toModel, rangeModel)

const emit = defineEmits<{ pick: [range: { from: IsoDate, to: IsoDate }], validity: [valid: boolean] }>()

const part = usePart('date-range-picker', props)
const field = useField(props)
const ui = useDefaults('DateRangePicker', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const open = ref(false)
const lang = useLang(props)
const example = computed(() => sampleDate(lang.value))
function outside(date: IsoDate): boolean {
  return (!!props.min && date < props.min) || (!!props.max && date > props.max) || (props.unavailable?.(date) ?? false)
}

const ends: Record<End, ReturnType<typeof useDateText>> = { from: useDateText(from, lang, outside), to: useDateText(to, lang, outside) }
const inputs: Record<End, Ref<HTMLInputElement | undefined>> = { from: ref(), to: ref() }
const reversed = computed(() => from.value !== null && to.value !== null && to.value < from.value)
const wrongEnd = computed<End | null>(() => (['from', 'to'] as End[]).find(end => ends[end].problem.value !== null) ?? (reversed.value ? 'to' : null))
const flagged = computed(() => field.invalid.value || wrongEnd.value !== null)

function trouble(): string | null {
  const end = wrongEnd.value
  if (end === null) {
    return null
  }
  const problem = ends[end].problem.value
  return problem === 'format' ? t('date_format', { pattern: example.value }) : problem === 'range' ? t('out_of_range') : t('range_reversed')
}

useDraft(trouble, () => {
  ends.from.restore()
  ends.to.restore()
}, valid => emit('validity', valid), () => inputs[wrongEnd.value as End].value)

function picked(date: IsoDate, close: () => void): void {
  ends.from.restore()
  ends.to.restore()
  if (from.value === null || to.value !== null || date < from.value) {
    set({ from: date, to: null })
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
  'aria-invalid': field.invalid.value || wrongEnd.value === end ? true : undefined,
  'aria-required': field.required.value ? true : undefined,
})

function clear(): void {
  set({ from: null, to: null })
}
</script>

<template>
  <div v-bind="part('root', { size: ui.size, invalid: flagged, disabled: field.disabled.value, filled: from !== null && to !== null })">
    <input :id="field.id.value" :ref="inputs.from" v-model="ends.from.text.value" v-bind="inputAttrs('from')" @blur="ends.from.commit()" @keydown.enter.prevent="ends.from.commit()" />
    <span v-bind="part('separator')" aria-hidden="true">–</span>
    <input :ref="inputs.to" v-model="ends.to.text.value" v-bind="inputAttrs('to')" @blur="ends.to.commit()" @keydown.enter.prevent="ends.to.commit()" />
    <span v-bind="part('end')">
      <button v-if="clearable && (from || to) && !field.disabled.value" v-bind="part('clear')" type="button" :aria-label="t('clear')" @click="clear">
        <SystemGlyph name="clear" />
      </button>
      <Popover v-model:open="open" sheet :title="t('choose_dates')" :unstyled="part.unstyled.value">
        <template #trigger="{ props: trigger }">
          <button v-bind="{ ...trigger, ...part('trigger') }" type="button" :aria-label="t('choose_dates')" :disabled="field.disabled.value">
            <Icon v-bind="part('icon')" :name="ICON.calendar" />
          </button>
        </template>
        <template #default="{ close }">
          <Calendar
            :range="{ from, to }"
            :unstyled="part.unstyled.value"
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
