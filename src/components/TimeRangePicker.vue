<script setup lang="ts">
import { computed, ref } from 'vue'
import { inheritFieldSize, useDraft, useField } from '../state/field.ts'
import { useDefaults } from '../state/defaults.ts'
import { useRangeModel } from '../state/range.ts'
import type { Range } from '../state/range.ts'
import type { ControlSize } from '../scale.ts'
import { useLang } from '../state/locale.ts'
import { useConfig, useT } from '../state/kit.ts'
import { useTimeText } from '../composables/time-text.ts'
import { blockedBy, DAY, formatDuration, formatTime, hourCycleOf } from '../lib/times.ts'
import type { DayMinute, HourCycle, TimeLimits } from '../lib/times.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Clock from './Clock.vue'
import type { ClockView } from './Clock.vue'
import Icon from './Icon.vue'
import Popover from './Popover.vue'

type End = 'from' | 'to'

const props = withDefaults(defineProps<{
  min?: DayMinute
  max?: DayMinute
  step?: number
  hourCycle?: HourCycle
  locale?: string
  unavailable?: (minute: DayMinute) => boolean
  duration?: number
  hideDuration?: boolean
  placeholder?: string
  size?: ControlSize
  id?: string
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'end' | 'input' | 'separator' | 'panel' | 'duration' | 'trigger' | 'icon' | 'tabs' | 'tab' | 'tabLabel' | 'tabValue' | 'total'>
  unstyled?: boolean
}>(), { step: 5, hourCycle: undefined, duration: 60, size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const fromModel = defineModel<DayMinute | null>('from', { default: null })
const toModel = defineModel<DayMinute | null>('to', { default: null })
const rangeModel = defineModel<Range<DayMinute> | null>('range')
const { from, to, set } = useRangeModel(fromModel, toModel, rangeModel)

const emit = defineEmits<{ pick: [range: { from: DayMinute, to: DayMinute }], validity: [valid: boolean] }>()

const part = usePart('time-range-picker', props)
const field = useField(props)
const ui = useDefaults('TimeRangePicker', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const config = useConfig()
const open = ref(false)
const active = ref<End>('from')
const view = ref<ClockView>('hours')
const lang = useLang(props)
const cycle = computed(() => props.hourCycle ?? hourCycleOf(lang.value))
const ceiling = computed(() => props.max ?? DAY)
const midnight = computed(() => ceiling.value >= DAY)

const startLimits = (): TimeLimits => ({ min: props.min, max: Math.min(ceiling.value, DAY - 1), unavailable: props.unavailable })
const endLimits = (): TimeLimits => ({
  min: from.value === null ? props.min : from.value + 1,
  max: ceiling.value,
  unavailable: props.unavailable,
})

const start = useTimeText(from, { cycle, locale: lang, step: () => props.step, limits: startLimits })
const end = useTimeText(to, { cycle, locale: lang, step: () => props.step, limits: endLimits })

const reversed = computed(() => from.value !== null && to.value !== null && to.value <= from.value)
const blocked = computed(() => (from.value !== null && blockedBy(startLimits(), from.value)) || (to.value !== null && blockedBy(endLimits(), to.value)))
const flagged = computed(() => field.invalid.value || start.wrong.value || end.wrong.value || blocked.value)

function trouble(): string | null {
  const unread = [start, end].find(side => side.problem.value === 'format')
  if (unread) {
    return t('time_format', { pattern: unread.example.value })
  }
  return start.wrong.value || end.wrong.value || blocked.value ? t('out_of_range') : null
}

useDraft(trouble, () => {
  start.restore()
  end.restore()
}, valid => emit('validity', valid))

const length = computed(() => (from.value === null || to.value === null || reversed.value ? null : to.value - from.value))
const total = computed(() => (length.value === null ? '' : formatDuration(length.value, lang.value, config.i18n.catalogs)))
const shown = (value: DayMinute | null) => (value === null ? '--:--' : formatTime(value, cycle.value, lang.value))

const startClock = computed({
  get: () => from.value,
  set: (value: DayMinute | null) => {
    const kept = length.value ?? props.duration
    const next = Math.min((value as DayMinute) + kept, ceiling.value)
    set({ from: value, to: blockedBy({ ...endLimits(), min: (value as DayMinute) + 1 }, next) ? null : next })
  },
})

const endClock = computed({
  get: () => (to.value === DAY ? 0 : to.value),
  set: (value: DayMinute | null) => {
    to.value = value === 0 && midnight.value ? DAY : value
  },
})

const clock = computed({
  get: () => (active.value === 'from' ? startClock.value : endClock.value),
  set: (value: DayMinute | null) => {
    if (active.value === 'from') {
      startClock.value = value
    }
    else {
      endClock.value = value
    }
  },
})

const endBlocked = (value: DayMinute) => {
  const real = value === 0 && midnight.value ? DAY : value
  return blockedBy(endLimits(), real)
}

function edit(which: End): void {
  active.value = which
  view.value = 'hours'
}

function opened(value: boolean): void {
  open.value = value
  if (value) {
    edit(from.value === null || to.value !== null ? 'from' : 'to')
  }
}

function picked(close: () => void): void {
  if (active.value === 'from') {
    edit('to')
    return
  }
  close()
  if (from.value !== null && to.value !== null) {
    emit('pick', { from: from.value, to: to.value })
  }
}
</script>

<template>
  <div v-bind="part('root', { size: ui.size, cycle, invalid: flagged, disabled: field.disabled.value, filled: from !== null && to !== null })">
    <input
      :id="field.id.value"
      v-model="start.text.value"
      v-bind="part('input', { end: 'from' })"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      :placeholder="placeholder ?? start.example.value"
      :title="t('time_format', { pattern: start.example.value })"
      :disabled="field.disabled.value"
      :aria-label="t('time_start')"
      :aria-describedby="field.describedBy.value"
      :aria-invalid="flagged ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      @blur="start.commit"
      @keydown.enter.prevent="start.commit"
      @keydown="start.nudge"
    />
    <span v-bind="part('separator')" aria-hidden="true">–</span>
    <input
      v-model="end.text.value"
      v-bind="part('input', { end: 'to' })"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      :placeholder="placeholder ?? end.example.value"
      :title="t('time_format', { pattern: end.example.value })"
      :disabled="field.disabled.value"
      :aria-label="t('time_end')"
      :aria-describedby="field.describedBy.value"
      :aria-invalid="flagged ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      @blur="end.commit"
      @keydown.enter.prevent="end.commit"
      @keydown="end.nudge"
    />
    <span v-bind="part('end')">
      <span v-if="!hideDuration && total" v-bind="part('duration')">{{ total }}</span>
      <Popover :open="open" sheet :title="t('choose_time')" @update:open="opened">
        <template #trigger="{ props: trigger }">
          <button v-bind="{ ...trigger, ...part('trigger') }" type="button" :aria-label="t('choose_time')" :disabled="field.disabled.value">
            <Icon v-bind="part('icon')" :name="ICON.clock" />
          </button>
        </template>
        <template #default="{ close }">
          <div v-bind="part('panel')" :class="part.styled('m-time-range-popup')">
            <div v-bind="part('tabs')" role="group" :aria-label="t('choose_time')">
              <button v-for="which in (['from', 'to'] as End[])" :key="which" v-bind="part('tab', { active: active === which, end: which })" type="button" :aria-pressed="active === which" @click="edit(which)">
                <span v-bind="part('tabLabel')">{{ t(which === 'from' ? 'time_start' : 'time_end') }}</span>
                <span v-bind="part('tabValue')">{{ shown(which === 'from' ? from : to) }}</span>
              </button>
              <span v-if="total" v-bind="part('total')">{{ total }}</span>
            </div>
            <Clock
              v-model="clock"
              v-model:view="view"
              :min="active === 'from' ? min : undefined"
              :max="active === 'from' ? Math.min(ceiling, DAY - 1) : undefined"
              :step="step"
              :hour-cycle="cycle"
              :locale="lang"
              :unavailable="active === 'from' ? unavailable : endBlocked"
              :label="t(active === 'from' ? 'time_start' : 'time_end')"
              autofocus
              @pick="picked(close)"
            />
          </div>
        </template>
      </Popover>
    </span>
  </div>
</template>
