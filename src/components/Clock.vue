<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useLang } from '../composables/locale.ts'
import { useT } from '../config.ts'
import { blockedBy, DAY, formatTime, hourCycleOf, periodsOf, snapStep, steadyStep, walk } from '../composables/times.ts'
import type { DayMinute, HourCycle } from '../composables/times.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

export type ClockView = 'hours' | 'minutes'

const SIZE = 256
const CENTER = SIZE / 2
const OUTER = 100
const INNER = 64
const TYPING_PAUSE = 1000

const props = withDefaults(defineProps<{
  min?: DayMinute
  max?: DayMinute
  step?: number
  hourCycle?: HourCycle
  locale?: string
  unavailable?: (minute: DayMinute) => boolean
  label?: string
  autofocus?: boolean
  pt?: PassThrough<'root' | 'header' | 'segment' | 'separator' | 'periods' | 'period' | 'dial' | 'face' | 'plate' | 'hand' | 'knob' | 'pin' | 'number'>
  unstyled?: boolean
}>(), { step: 5, hourCycle: undefined })

const model = defineModel<DayMinute | null>({ default: null })
const view = defineModel<ClockView>('view', { default: 'hours' })

const emit = defineEmits<{ pick: [minute: DayMinute] }>()

const part = usePart('clock', props)
const t = useT()
const lang = useLang(props)
const cycle = computed<HourCycle>(() => props.hourCycle ?? hourCycleOf(lang.value))
const stride = computed(() => steadyStep(props.step))
const periods = computed(() => periodsOf(lang.value))
const limits = computed(() => ({ min: props.min, max: props.max, unavailable: props.unavailable }))
const dayValue = computed(() => (model.value === null ? null : model.value % DAY))
const hour = computed(() => (dayValue.value === null ? null : Math.floor(dayValue.value / 60)))
const minute = computed(() => (dayValue.value === null ? null : dayValue.value % 60))
const pm = ref((hour.value ?? 0) >= 12)
const dragging = ref(false)
const dial = ref<HTMLElement>()

watch(hour, (value) => {
  if (value !== null) {
    pm.value = value >= 12
  }
})

const blocked = (value: DayMinute) => blockedBy(limits.value, value)
const hourBlocked = (value: number) => Array.from({ length: Math.ceil(60 / stride.value) }, (_, i) => value * 60 + i * stride.value).every(blocked)

const pad = (n: number) => String(n).padStart(2, '0')
const shownHour = computed(() => (hour.value === null ? '--' : cycle.value === 12 ? String(hour.value % 12 || 12) : pad(hour.value)))
const shownMinute = computed(() => (minute.value === null ? '--' : pad(minute.value)))
const spoken = computed(() => (model.value === null ? undefined : formatTime(model.value, cycle.value, lang.value)))

interface Mark { value: number, label: string, x: number, y: number, inner: boolean, selected: boolean, unavailable: boolean }

const point = (index: number, radius: number) => {
  const angle = (index * Math.PI) / 6
  return { x: CENTER + radius * Math.sin(angle), y: CENTER - radius * Math.cos(angle) }
}

function hourOf(index: number, inner: boolean): number {
  if (cycle.value === 12) {
    return index + (pm.value ? 12 : 0)
  }
  return inner ? (index === 0 ? 0 : index + 12) : index || 12
}

const marks = computed<Mark[]>(() => {
  if (view.value === 'minutes') {
    return Array.from({ length: 12 }, (_, index) => {
      const value = index * 5
      return { value, label: pad(value), ...point(index, OUTER), inner: false, selected: minute.value === value, unavailable: hour.value !== null && blocked(hour.value * 60 + value) }
    })
  }
  const rings = cycle.value === 24 ? [false, true] : [false]
  return rings.flatMap(inner => Array.from({ length: 12 }, (_, index) => {
    const value = hourOf(index, inner)
    return { value, label: inner ? pad(value) : String(cycle.value === 12 ? index || 12 : value), ...point(index, inner ? INNER : OUTER), inner, selected: hour.value === value, unavailable: hourBlocked(value) }
  }))
})

const reach = computed(() => (view.value === 'hours' && cycle.value === 24 && hour.value !== null && (hour.value === 0 || hour.value > 12) ? INNER : OUTER))
const target = computed(() => {
  if (dayValue.value === null) {
    return null
  }
  return view.value === 'hours' ? ((hour.value as number) % 12) * 30 : (minute.value as number) * 6
})
const turn = ref(target.value ?? 0)
watch(target, (next) => {
  if (next !== null) {
    turn.value += ((next - turn.value) % 360 + 540) % 360 - 180
  }
})
const between = computed(() => view.value === 'minutes' && minute.value !== null && minute.value % 5 !== 0)

let latest = model.value
watch(model, value => (latest = value))

function choose(value: DayMinute): boolean {
  if (blocked(value)) {
    return false
  }
  latest = value
  model.value = value
  return true
}

function chooseHour(value: number): void {
  const keep = minute.value ?? 0
  if (!choose(value * 60 + keep)) {
    const first = walk(limits.value, value * 60, stride.value, value * 60 + 59)
    if (first !== null) {
      choose(first)
    }
  }
}

function chooseMinute(value: number): void {
  choose((hour.value ?? (cycle.value === 12 && pm.value ? 12 : 0)) * 60 + value)
}

function locate(event: PointerEvent): { angle: number, inner: boolean } {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const x = ((event.clientX - box.left) / (box.width || SIZE)) * SIZE - CENTER
  const y = ((event.clientY - box.top) / (box.height || SIZE)) * SIZE - CENTER
  return { angle: ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360, inner: Math.hypot(x, y) < (OUTER + INNER) / 2 }
}

function track(event: PointerEvent): void {
  const { angle, inner } = locate(event)
  if (view.value === 'hours') {
    chooseHour(hourOf(Math.round(angle / 30) % 12, inner))
  }
  else {
    chooseMinute((Math.round(angle / (6 * stride.value)) * stride.value) % 60)
  }
}

function press(event: PointerEvent): void {
  if (event.button !== 0) {
    return
  }
  event.preventDefault()
  dragging.value = true
  dial.value?.focus()
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  track(event)
}

function move(event: PointerEvent): void {
  if (dragging.value) {
    track(event)
  }
}

function release(): void {
  if (!dragging.value) {
    return
  }
  dragging.value = false
  finish()
}

function finish(): void {
  if (view.value === 'hours') {
    view.value = 'minutes'
  }
  else if (latest !== null) {
    emit('pick', latest)
  }
}

function setPeriod(next: boolean): void {
  pm.value = next
  if (hour.value !== null && (hour.value >= 12) !== next) {
    choose(model.value as number + (next ? 720 : -720))
  }
}

let typed = ''
let pause: ReturnType<typeof setTimeout> | undefined

function type(digit: string): void {
  clearTimeout(pause)
  pause = setTimeout(() => (typed = ''), TYPING_PAUSE)
  const limit = view.value === 'hours' ? (cycle.value === 12 ? 12 : 23) : 59
  typed = Number(typed + digit) > limit ? digit : typed + digit
  const value = Number(typed)
  const done = typed.length === 2 || value * 10 > limit
  if (view.value === 'hours') {
    chooseHour(cycle.value === 12 ? (value % 12) + (pm.value ? 12 : 0) : value)
  }
  else {
    chooseMinute(value)
  }
  if (done) {
    typed = ''
    finish()
  }
}

function keydown(event: KeyboardEvent): void {
  const unit = view.value === 'hours' ? 60 : stride.value
  const direction = ({ ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 } as Record<string, number>)[event.key]
  const period = ({ a: false, p: true } as Record<string, boolean>)[event.key.toLowerCase()]
  if (direction) {
    const moved = view.value === 'hours' ? (dayValue.value as number) + direction * unit : snapStep(dayValue.value as number, unit, direction)
    const start = model.value === null ? (direction > 0 ? props.min ?? 0 : Math.min(props.max ?? DAY - 1, DAY - 1)) : moved
    const next = walk(limits.value, (start + DAY) % DAY, direction * unit)
    if (next !== null) {
      choose(next)
    }
  }
  else if (event.key === 'Home' || event.key === 'End') {
    const edge = event.key === 'Home' ? walk(limits.value, 0, stride.value) : walk(limits.value, DAY - 1 - ((DAY - 1) % stride.value), -stride.value)
    if (edge !== null) {
      choose(edge)
    }
  }
  else if (/^\d$/.test(event.key)) {
    type(event.key)
  }
  else if (event.key === 'Enter' || event.key === ' ') {
    finish()
  }
  else if (event.key === ':') {
    view.value = 'minutes'
  }
  else if (cycle.value === 12 && period !== undefined) {
    setPeriod(period)
  }
  else {
    return
  }
  event.preventDefault()
}

onBeforeUnmount(() => clearTimeout(pause))
</script>

<template>
  <div v-bind="part('root', { view, cycle, dragging })" role="group" :aria-label="label ?? t('choose_time')">
    <div v-bind="part('header')">
      <button v-bind="part('segment', { active: view === 'hours', kind: 'hours' })" type="button" :aria-label="`${shownHour} ${t('hours')}`" :aria-pressed="view === 'hours'" @click="view = 'hours'">{{ shownHour }}</button>
      <span v-bind="part('separator')" aria-hidden="true">:</span>
      <button v-bind="part('segment', { active: view === 'minutes', kind: 'minutes' })" type="button" :aria-label="`${shownMinute} ${t('minutes')}`" :aria-pressed="view === 'minutes'" @click="view = 'minutes'">{{ shownMinute }}</button>
      <div v-if="cycle === 12" v-bind="part('periods')" role="group" :aria-label="t('period')">
        <button v-for="(name, index) in periods" :key="name" v-bind="part('period', { active: pm === (index === 1) })" type="button" :aria-pressed="pm === (index === 1)" @click="setPeriod(index === 1)">{{ name }}</button>
      </div>
    </div>
    <div
      ref="dial"
      v-bind="part('dial')"
      role="slider"
      tabindex="0"
      :autofocus="autofocus ? true : undefined"
      :aria-label="t(view)"
      :aria-valuemin="0"
      :aria-valuemax="view === 'hours' ? 23 : 59"
      :aria-valuenow="(view === 'hours' ? hour : minute) ?? undefined"
      :aria-valuetext="spoken"
      @pointerdown="press"
      @pointermove="move"
      @pointerup="release"
      @pointercancel="release"
      @keydown="keydown"
    >
      <svg v-bind="part('face')" :viewBox="`0 0 ${SIZE} ${SIZE}`" aria-hidden="true">
        <circle v-bind="part('plate')" :cx="CENTER" :cy="CENTER" :r="CENTER - 4" />
        <g v-if="target !== null" v-bind="part('hand', { between })" :style="{ transform: `rotate(${turn}deg)` }">
          <line :x1="CENTER" :y1="CENTER" :x2="CENTER" :y2="CENTER - reach" />
          <circle :cx="CENTER" :cy="CENTER" r="4" />
          <circle v-bind="part('knob')" :cx="CENTER" :cy="CENTER - reach" r="18" />
          <circle v-if="between" v-bind="part('pin')" :cx="CENTER" :cy="CENTER - reach" r="3" />
        </g>
        <text
          v-for="mark in marks"
          :key="`${view}-${mark.inner}-${mark.value}`"
          v-bind="part('number', { selected: mark.selected && !between, inner: mark.inner, unavailable: mark.unavailable })"
          :x="mark.x"
          :y="mark.y"
          text-anchor="middle"
          dominant-baseline="central"
        >{{ mark.label }}</text>
      </svg>
    </div>
  </div>
</template>
