<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useLang } from '../state/locale.ts'
import { useConfig, useT } from '../state/kit.ts'
import { addDays, addMonths, clamp, dateLabel, firstDayOf, fromIso, monthGrid, today as dayIn } from '../lib/dates.ts'
import type { IsoDate } from '../lib/dates.ts'
import { inlineStep } from '../composables/direction.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const YEARS_PER_PAGE = 12
import SystemGlyph from './SystemGlyph.vue'

const props = withDefaults(defineProps<{
  min?: IsoDate
  max?: IsoDate
  today?: IsoDate
  firstDay?: number
  locale?: string
  unavailable?: (date: IsoDate) => boolean
  label?: string
  startView?: 'days' | 'years'
  autofocus?: boolean
  range?: { from: IsoDate | null, to: IsoDate | null }
  pt?: PassThrough<'root' | 'header' | 'title' | 'nav' | 'grid' | 'weekday' | 'day' | 'cells' | 'cell'>
  unstyled?: boolean
}>(), { firstDay: undefined, startView: 'days' })

const model = defineModel<IsoDate | null>({ default: null })

const emit = defineEmits<{ pick: [date: IsoDate] }>()

const part = usePart('calendar', props)
const t = useT()
const config = useConfig()
const currentDay = () => props.today ?? dayIn(config.timeZone)
const grid = ref<HTMLElement>()
const cells = ref<HTMLElement>()
const COLUMNS = 3
const focus = ref<IsoDate>(clamp(model.value ?? props.range?.from ?? currentDay(), props.min, props.max))
const month = computed(() => `${focus.value.slice(0, 7)}-01`)
const lang = useLang(props)
const weekStart = computed(() => props.firstDay ?? firstDayOf(lang.value))
const weeks = computed(() => monthGrid(month.value, weekStart.value))
const title = computed(() => dateLabel(month.value, lang.value, 'title'))
const weekdays = computed(() => weeks.value.flat().slice(0, 7).map(date => ({
  short: dateLabel(date, lang.value, 'weekday'),
  long: dateLabel(date, lang.value, 'weekdayLong'),
})))
const now = ref(currentDay())
let midnight: ReturnType<typeof setTimeout> | undefined

function refreshToday(): void {
  now.value = currentDay()
  clearTimeout(midnight)
  const clock = new Date()
  const next = new Date(clock.getFullYear(), clock.getMonth(), clock.getDate() + 1).getTime() - clock.getTime()
  midnight = setTimeout(refreshToday, next + 1000)
}

watch(() => props.today, refreshToday)

onMounted(() => {
  refreshToday()
  document.addEventListener('visibilitychange', refreshToday)
})

onBeforeUnmount(() => {
  clearTimeout(midnight)
  document.removeEventListener('visibilitychange', refreshToday)
})
const view = ref<'days' | 'months' | 'years'>(props.startView === 'years' && !model.value ? 'years' : 'days')
const year = computed(() => Number(focus.value.slice(0, 4)))
const page = computed(() => year.value - (year.value % YEARS_PER_PAGE))
const years = computed(() => Array.from({ length: YEARS_PER_PAGE }, (_, i) => page.value + i))
const months = computed(() => Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  name: dateLabel(`2000-${String(i + 1).padStart(2, '0')}-01`, lang.value, 'month'),
})))
const heading = computed(() => {
  if (view.value === 'years') {
    return `${years.value[0]} – ${years.value[YEARS_PER_PAGE - 1]}`
  }
  return view.value === 'months' ? String(year.value) : title.value
})
const step = computed(() => ({ days: 1, months: 12, years: 12 * YEARS_PER_PAGE })[view.value])
const previousLabel = computed(() => t(({ days: 'previous_month', months: 'previous_year', years: 'previous_years' } as const)[view.value]))
const nextLabel = computed(() => t(({ days: 'next_month', months: 'next_year', years: 'next_years' } as const)[view.value]))

watch(model, (value) => {
  if (value) {
    focus.value = value
  }
})

watch(() => props.range?.from, (from) => {
  if (from) {
    focus.value = clamp(from, props.min, props.max)
  }
})

watch(() => [props.min, props.max], () => {
  focus.value = clamp(focus.value, props.min, props.max)
})

const preview = ref<IsoDate | null>(null)

const span = computed(() => {
  const from = props.range?.from ?? null
  const to = props.range?.to ?? (from && preview.value && preview.value > from ? preview.value : null)
  return { from, to }
})

function rangeOf(date: IsoDate) {
  const { from, to } = span.value
  return {
    rangeStart: date === from,
    rangeEnd: date === to,
    inRange: !!from && !!to && date > from && date < to,
  }
}

const chosen = (date: IsoDate) => (props.range ? date === span.value.from || date === span.value.to || rangeOf(date).inRange : date === model.value)

function outside(date: IsoDate): boolean {
  return (!!props.min && date < props.min) || (!!props.max && date > props.max) || (props.unavailable?.(date) ?? false)
}

const closed = computed(() => new Set(weeks.value.flat().filter(outside)))
const blocked = (date: IsoDate) => closed.value.has(date)

function spoken(date: IsoDate): string {
  return dateLabel(date, lang.value, 'full')
}

function pick(date: IsoDate): void {
  if (blocked(date)) {
    return
  }
  model.value = date
  focus.value = date
  emit('pick', date)
}

async function go(date: IsoDate): Promise<void> {
  focus.value = clamp(date, props.min, props.max)
  await nextTick()
  grid.value?.querySelector<HTMLElement>(`[data-date="${focus.value}"]`)?.focus()
}

function shiftMonth(months: number): void {
  focus.value = clamp(addMonths(focus.value, months), props.min, props.max)
}

function zoomOut(): void {
  view.value = view.value === 'days' ? 'months' : 'years'
}

function yearOutside(value: number): boolean {
  return (!!props.min && value < Number(props.min.slice(0, 4))) || (!!props.max && value > Number(props.max.slice(0, 4)))
}

function monthOutside(value: number): boolean {
  const key = `${year.value}-${String(value).padStart(2, '0')}`
  return (!!props.min && key < props.min.slice(0, 7)) || (!!props.max && key > props.max.slice(0, 7))
}

function chooseYear(value: number): void {
  if (yearOutside(value)) {
    return
  }
  focus.value = clamp(addMonths(focus.value, (value - year.value) * 12), props.min, props.max)
  view.value = 'months'
}

function chooseMonth(value: number): void {
  if (monthOutside(value)) {
    return
  }
  focus.value = clamp(addMonths(focus.value, value - Number(focus.value.slice(5, 7))), props.min, props.max)
  view.value = 'days'
  void go(focus.value)
}

async function cellKey(event: KeyboardEvent): Promise<void> {
  const vertical: Record<string, number> = { ArrowDown: COLUMNS, ArrowUp: -COLUMNS }
  const delta = inlineStep(event, cells.value) || vertical[event.key]
  const edge = ({ Home: 'first', End: 'last' } as Record<string, 'first' | 'last'>)[event.key]
  if (!delta && !edge) {
    return
  }
  event.preventDefault()
  if (view.value === 'years') {
    const target = edge === 'first' ? page.value : edge === 'last' ? page.value + YEARS_PER_PAGE - 1 : year.value + (delta as number)
    focus.value = clamp(addMonths(focus.value, (target - year.value) * 12), props.min, props.max)
  }
  else {
    const current = Number(focus.value.slice(5, 7))
    const by = edge === 'first' ? 1 - current : edge === 'last' ? 12 - current : delta as number
    focus.value = clamp(addMonths(focus.value, by), props.min, props.max)
  }
  await nextTick()
  cells.value?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
}

function keydown(event: KeyboardEvent, date: IsoDate): void {
  const step = inlineStep(event, grid.value)
  const weekday = (fromIso(date).getUTCDay() - weekStart.value + 7) % 7
  const target: Record<string, IsoDate> = {
    ArrowDown: addDays(date, 7),
    ArrowUp: addDays(date, -7),
    PageDown: addMonths(date, event.shiftKey ? 12 : 1),
    PageUp: addMonths(date, event.shiftKey ? -12 : -1),
    Home: addDays(date, -weekday),
    End: addDays(date, 6 - weekday),
  }
  const to = step === 0 ? target[event.key] : addDays(date, step)
  if (to) {
    void go(to)
  }
  else if (event.key === 'Enter' || event.key === ' ') {
    pick(date)
  }
  else {
    return
  }
  event.preventDefault()
}
</script>

<template>
  <div v-bind="part('root')" role="group" :aria-label="label ?? title">
    <div v-bind="part('header')">
      <button v-bind="part('nav', { direction: 'previous' })" type="button" :aria-label="previousLabel" :disabled="!!min && addDays(view === 'days' ? month : `${view === 'months' ? year : page}-01-01`, -1) < min" @click="shiftMonth(-step)">
        <SystemGlyph name="previous" />
      </button>
      <h2 v-bind="part('title')" aria-live="polite">
        <button v-if="view !== 'years'" type="button" @click="zoomOut">{{ heading }}</button>
        <template v-else>
          {{ heading }}
        </template>
      </h2>
      <button v-bind="part('nav', { direction: 'next' })" type="button" :aria-label="nextLabel" :disabled="!!max && (view === 'days' ? addMonths(month, 1) : `${(view === 'months' ? year : page + YEARS_PER_PAGE - 1) + 1}-01-01`) > max" @click="shiftMonth(step)">
        <SystemGlyph name="next" />
      </button>
    </div>
    <div v-if="view === 'years'" ref="cells" v-bind="part('cells', { kind: 'years' })" role="group" :aria-label="t('choose_year')" @keydown="cellKey">
      <button
        v-for="value in years"
        :key="value"
        v-bind="part('cell', { selected: value === Number(model?.slice(0, 4)), current: value === Number(now.slice(0, 4)), unavailable: yearOutside(value) })"
        type="button"
        :tabindex="value === year ? 0 : -1"
        :aria-current="value === Number(model?.slice(0, 4)) ? 'true' : undefined"
        :aria-disabled="yearOutside(value) ? 'true' : undefined"
        @click="chooseYear(value)"
      >
        {{ value }}
      </button>
    </div>
    <div v-else-if="view === 'months'" ref="cells" v-bind="part('cells', { kind: 'months' })" role="group" :aria-label="t('choose_month')" @keydown="cellKey">
      <button
        v-for="item in months"
        :key="item.value"
        v-bind="part('cell', { selected: model?.slice(0, 7) === `${year}-${String(item.value).padStart(2, '0')}`, current: now.slice(0, 7) === `${year}-${String(item.value).padStart(2, '0')}`, unavailable: monthOutside(item.value) })"
        type="button"
        :tabindex="item.value === Number(focus.slice(5, 7)) ? 0 : -1"
        :aria-current="model?.slice(0, 7) === `${year}-${String(item.value).padStart(2, '0')}` ? 'true' : undefined"
        :aria-disabled="monthOutside(item.value) ? 'true' : undefined"
        @click="chooseMonth(item.value)"
      >
        {{ item.name }}
      </button>
    </div>
    <table v-else ref="grid" v-bind="part('grid')" role="grid" :aria-label="title" :aria-multiselectable="range ? 'true' : undefined" @pointerleave="preview = null">
      <thead>
        <tr>
          <th v-for="day in weekdays" :key="day.long" v-bind="part('weekday')" scope="col" :abbr="day.long">{{ day.short }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="week in weeks" :key="week[0]">
          <td v-for="date in week" :key="date" role="gridcell" :aria-selected="chosen(date) ? 'true' : undefined">
            <button
              v-bind="part('day', { outside: date.slice(0, 7) !== month.slice(0, 7), today: date === now, selected: range ? date === span.from || date === span.to : date === model, unavailable: blocked(date), ...(range ? rangeOf(date) : {}) })"
              type="button"
              :data-date="date"
              :tabindex="date === focus ? 0 : -1"
              :autofocus="autofocus && date === focus ? true : undefined"
              :aria-label="spoken(date)"
              :aria-current="date === now ? 'date' : undefined"
              :aria-disabled="blocked(date) ? 'true' : undefined"
              @click="pick(date)"
              @keydown="keydown($event, date)"
              @pointerenter="range && (preview = date)"
              @focus="range && (preview = date)"
            >
              {{ Number(date.slice(8)) }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
