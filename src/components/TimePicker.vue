<script setup lang="ts">
import { computed, ref } from 'vue'
import { inheritFieldSize, useDraft, useField } from '../state/field.ts'
import { useDefaults } from '../state/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { useLang } from '../state/locale.ts'
import { useT } from '../state/kit.ts'
import { useTimeText } from '../composables/time-text.ts'
import { hourCycleOf } from '../lib/times.ts'
import type { DayMinute, HourCycle } from '../lib/times.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Clock from './Clock.vue'
import type { ClockView } from './Clock.vue'
import Icon from './Icon.vue'
import Popover from './Popover.vue'
import SystemGlyph from './SystemGlyph.vue'

const props = withDefaults(defineProps<{
  min?: DayMinute
  max?: DayMinute
  step?: number
  hourCycle?: HourCycle
  locale?: string
  unavailable?: (minute: DayMinute) => boolean
  placeholder?: string
  clearable?: boolean
  size?: ControlSize
  id?: string
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'end' | 'input' | 'trigger' | 'icon' | 'clear'>
  unstyled?: boolean
}>(), { step: 5, hourCycle: undefined, clearable: false, size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<DayMinute | null>({ default: null })

const emit = defineEmits<{ validity: [valid: boolean] }>()

const part = usePart('time-picker', props)
const field = useField(props)
const ui = useDefaults('TimePicker', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const open = ref(false)
const view = ref<ClockView>('hours')
const lang = useLang(props)
const cycle = computed(() => props.hourCycle ?? hourCycleOf(lang.value))
const { text, problem, wrong, example, commit, nudge, restore } = useTimeText(model, { cycle, locale: lang, step: () => props.step, limits: () => props })
useDraft(() => (problem.value === 'format' ? t('time_format', { pattern: example.value }) : problem.value && t('out_of_range')), restore, valid => emit('validity', valid))
const flagged = computed(() => field.invalid.value || wrong.value)

function picked(close: () => void): void {
  restore()
  close()
}

function opened(value: boolean): void {
  open.value = value
  if (value) {
    view.value = 'hours'
  }
}
</script>

<template>
  <div v-bind="part('root', { size: ui.size, invalid: flagged, disabled: field.disabled.value, filled: model !== null })">
    <input
      :id="field.id.value"
      v-model="text"
      v-bind="part('input')"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      :placeholder="placeholder ?? example"
      :title="t('time_format', { pattern: example })"
      :disabled="field.disabled.value"
      :aria-describedby="field.describedBy.value"
      :aria-invalid="flagged ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      @blur="commit"
      @keydown.enter.prevent="commit"
      @keydown="nudge"
    />
    <span v-bind="part('end')">
      <button v-if="clearable && model !== null && !field.disabled.value" v-bind="part('clear')" type="button" :aria-label="t('clear')" @click="model = null">
        <SystemGlyph name="clear" />
      </button>
      <Popover :open="open" sheet :title="t('choose_time')" @update:open="opened">
        <template #trigger="{ props: trigger }">
          <button v-bind="{ ...trigger, ...part('trigger') }" type="button" :aria-label="t('choose_time')" :disabled="field.disabled.value">
            <Icon v-bind="part('icon')" :name="ICON.clock" />
          </button>
        </template>
        <template #default="{ close }">
          <Clock v-model="model" v-model:view="view" :min="min" :max="max" :step="step" :hour-cycle="cycle" :locale="lang" :unavailable="unavailable" autofocus @pick="picked(close)" />
        </template>
      </Popover>
    </span>
  </div>
</template>
