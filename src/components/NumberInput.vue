<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useConfig, useT } from '../state/kit.ts'
import { useDefaults } from '../state/defaults.ts'
import { inheritFieldSize, useDraft, useField } from '../state/field.ts'
import { composing } from '../lib/keys.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  min?: number
  max?: number
  step?: number
  bigStep?: number
  format?: Intl.NumberFormatOptions
  size?: ControlSize
  controls?: boolean
  id?: string
  invalid?: boolean
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'input' | 'decrement' | 'increment'>
  unstyled?: boolean
}>(), { min: -Infinity, max: Infinity, step: 1, size: undefined, controls: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<number | null>({ default: null })

const emit = defineEmits<{ validity: [valid: boolean] }>()

const ui = useDefaults('NumberInput', props, { size: 'md' as ControlSize, controls: true }, inheritFieldSize())
const part = usePart('number-input', props)
const field = useField(props)
const config = useConfig()
const t = useT()

const formatter = computed(() => new Intl.NumberFormat(config.i18n.locale.value, { useGrouping: false, maximumFractionDigits: 20, ...props.format }))
const decimal = computed(() => formatter.value.formatToParts(1.1).find(p => p.type === 'decimal')?.value ?? '.')
const grouping = computed(() => {
  const parts = new Intl.NumberFormat(config.i18n.locale.value).formatToParts(-1234567890.8)
  const sizes = parts.filter(p => p.type === 'integer').map(p => p.value.length)
  const mark = parts.find(p => p.type === 'group')?.value ?? ''
  return { mark: /^\s+$/.test(mark) ? ' ' : mark, middle: sizes.at(-2) as number, last: sizes.at(-1) as number }
})
const affixes = computed(() => formatter.value.formatToParts(-1.1)
  .filter(p => ['currency', 'literal', 'percentSign', 'unit'].includes(p.type))
  .map(p => p.value.replace(/\s/g, ''))
  .filter(Boolean)
  .map(affix => new RegExp([...affix].map(char => char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*'))))
const digits = computed(() => {
  const plain = new Intl.NumberFormat(config.i18n.locale.value, { useGrouping: false })
  return new Map(Array.from({ length: 10 }, (_, digit) => [plain.format(digit), String(digit)]))
})
const MINUS = new Set(['-', '\u2212', '\u2012', '\u2013'])
const DECIMAL = /^[-+]?(?:\d+\.?\d*|\.\d+)$/
const text = ref('')
const wrong = ref(false)

function show(value: number | null) {
  text.value = value === null ? '' : formatter.value.format(value)
}

function restore() {
  wrong.value = false
  show(model.value)
}

const writing = computed(() => JSON.stringify(formatter.value.resolvedOptions()))

watch([model, writing], restore, { immediate: true })

useDraft(() => (wrong.value ? t('number_format', { example: formatter.value.format(1234.5) }) : null), restore, valid => emit('validity', valid))
const flagged = computed(() => field.invalid.value || wrong.value)

function decimalsOf(value: number): number {
  const [digits = '', exponent = '0'] = String(value).split('e')
  return Math.max(0, (digits.split('.')[1] ?? '').length - Number(exponent))
}

function bounded(value: number, decimals: number): number {
  return Math.min(props.max, Math.max(props.min, Number(value.toFixed(Math.min(20, decimals)))))
}

const shownDecimals = computed(() => {
  const options = formatter.value.resolvedOptions()
  return (options.maximumFractionDigits as number) + (options.style === 'percent' ? 2 : 0)
})

function ungrouped(raw: string): string {
  const { mark, middle, last } = grouping.value
  const [whole = '', ...rest] = raw.split(decimal.value)
  const parts = mark ? whole.split(mark) : [whole]
  if (parts.length === 1) {
    return raw
  }
  const [first = '', ...tail] = parts
  const grouped = new RegExp(`^-?\\d{1,${middle}}$`).test(first)
    && tail.slice(0, -1).every(part => part.length === middle && /^\d+$/.test(part))
    && new RegExp(`^\\d{${last}}$`).test(tail.at(-1) as string)
  return grouped ? [parts.join(''), ...rest].join(decimal.value) : raw
}

function parse(raw: string): number | null {
  const bare = affixes.value.reduce((rest, affix) => rest.replace(affix, ''), raw).trim().replace(/\s+/g, ' ')
  const plain = [...bare].map(char => (MINUS.has(char) ? '-' : digits.value.get(char) ?? char)).join('').replace(/^- /, '-')
  const clean = ungrouped(plain).replace(decimal.value, '.')
  if (clean === '' || clean === '-') {
    return null
  }
  const share = props.format?.style === 'percent' && /[%\u066a]/.test(raw) ? 100 : 1
  return DECIMAL.test(clean) ? Number(clean) / share : Number.NaN
}

function commit() {
  if (model.value !== null && text.value === formatter.value.format(model.value)) {
    wrong.value = false
    return
  }
  const typed = parse(text.value)
  if (typed !== null && !Number.isFinite(typed)) {
    wrong.value = true
    return
  }
  model.value = typed === null ? null : bounded(typed, shownDecimals.value)
  restore()
}

function by(delta: number) {
  const from = model.value ?? (Number.isFinite(props.min) ? props.min : 0)
  const next = bounded(from + delta, Math.max(decimalsOf(props.step), decimalsOf(from)))
  if (Number.isFinite(next)) {
    model.value = next
    restore()
  }
}

const inactive = computed(() => field.disabled.value || props.readonly)
const atMin = computed(() => model.value !== null && model.value <= props.min)
const atMax = computed(() => model.value !== null && model.value >= props.max)

function onKey(event: KeyboardEvent) {
  if (composing(event)) {
    return
  }
  const big = props.bigStep ?? props.step * 10
  const moves: Record<string, () => void> = {
    ArrowUp: () => by(props.step),
    ArrowDown: () => by(-props.step),
    PageUp: () => by(big),
    PageDown: () => by(-big),
    Enter: commit,
  }
  if (Number.isFinite(props.min)) {
    moves.Home = () => (model.value = props.min)
  }
  if (Number.isFinite(props.max)) {
    moves.End = () => (model.value = props.max)
  }
  const move = moves[event.key]
  if (!move || inactive.value) {
    return
  }
  event.preventDefault()
  move()
}
</script>

<template>
  <div
    v-bind="part('root', { size: ui.size, invalid: flagged, disabled: field.disabled.value, readonly }, { class: part.styled('m-input') })"
    :class="$attrs.class"
    :style="$attrs.style as string"
  >
    <button
      v-if="ui.controls"
      v-bind="part('decrement')"
      type="button"
      tabindex="-1"
      :aria-label="t('decrease')"
      :disabled="inactive || atMin"
      @click="by(-step)"
    >
      <Icon :name="ICON.minus" />
    </button>
    <input
      :id="field.id.value"
      v-model="text"
      v-bind="part('input', {}, { ...$attrs, class: undefined, style: undefined })"
      type="text"
      inputmode="decimal"
      role="spinbutton"
      autocomplete="off"
      :aria-valuenow="model ?? undefined"
      :aria-valuemin="Number.isFinite(min) ? min : undefined"
      :aria-valuemax="Number.isFinite(max) ? max : undefined"
      :aria-valuetext="format && model !== null ? text : undefined"
      :disabled="field.disabled.value"
      :readonly="readonly"
      :required="field.required.value"
      :aria-invalid="flagged ? 'true' : undefined"
      :aria-describedby="field.describedBy.value"
      @keydown="onKey"
      @blur="commit"
    />
    <button
      v-if="ui.controls"
      v-bind="part('increment')"
      type="button"
      tabindex="-1"
      :aria-label="t('increase')"
      :disabled="inactive || atMax"
      @click="by(step)"
    >
      <Icon :name="ICON.plus" />
    </button>
  </div>
</template>
