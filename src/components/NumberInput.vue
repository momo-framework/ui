<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useConfig, useT } from '../config.ts'
import { useDefaults } from '../composables/defaults.ts'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { composing } from '../composables/keys.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'
import { ICON } from '../icons/lucide.ts'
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

const ui = useDefaults('NumberInput', props, { size: 'md' as ControlSize, controls: true }, inheritFieldSize())
const part = usePart('number-input', props)
const field = useField(props)
const config = useConfig()
const t = useT()

const formatter = computed(() => new Intl.NumberFormat(config.i18n.locale.value, { useGrouping: false, maximumFractionDigits: 20, ...props.format }))
const decimal = computed(() => formatter.value.formatToParts(1.1).find(p => p.type === 'decimal')?.value ?? '.')
const digits = computed(() => {
  const plain = new Intl.NumberFormat(config.i18n.locale.value, { useGrouping: false })
  return new Map(Array.from({ length: 10 }, (_, digit) => [plain.format(digit), String(digit)]))
})
const MINUS = new Set(['-', '\u2212', '\u2012', '\u2013'])
const text = ref('')

function show(value: number | null) {
  text.value = value === null ? '' : formatter.value.format(value)
}

watch([model, formatter], ([value]) => show(value), { immediate: true })

function decimalsOf(value: number): number {
  const [digits = '', exponent = '0'] = String(value).split('e')
  return Math.max(0, (digits.split('.')[1] ?? '').length - Number(exponent))
}

function bounded(value: number, decimals: number): number {
  return Number(Math.min(props.max, Math.max(props.min, value)).toFixed(Math.min(20, decimals)))
}

const shownDecimals = computed(() => formatter.value.resolvedOptions().maximumFractionDigits as number)

function parse(raw: string): number | null {
  const clean = [...raw.replace(/\s/g, '')]
    .map(char => (char === decimal.value ? '.' : MINUS.has(char) ? '-' : digits.value.get(char) ?? char))
    .join('')
  if (clean === '' || clean === '-') {
    return null
  }
  const value = Number(clean)
  return Number.isNaN(value) ? model.value : bounded(value, shownDecimals.value)
}

function commit() {
  model.value = parse(text.value)
  show(model.value)
}

function by(delta: number) {
  const from = model.value ?? (Number.isFinite(props.min) ? props.min : 0)
  model.value = bounded(from + delta, Math.max(decimalsOf(props.step), decimalsOf(from)))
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
    Home: () => Number.isFinite(props.min) && (model.value = props.min),
    End: () => Number.isFinite(props.max) && (model.value = props.max),
    Enter: commit,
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
    v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value, readonly }, { class: part.styled('m-input') })"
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
      :aria-invalid="field.invalid.value ? 'true' : undefined"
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
