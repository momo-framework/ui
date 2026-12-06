<script setup lang="ts">
import { computed } from 'vue'
import { useConfig } from '../config.ts'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  min?: number
  max?: number
  step?: number
  showValue?: boolean
  marks?: number[]
  format?: Intl.NumberFormatOptions
  label?: string
  id?: string
  size?: ControlSize
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'input' | 'value' | 'marks' | 'mark'>
  unstyled?: boolean
}>(), { size: undefined, min: 0, max: 100, step: 1, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<number>({ required: true })

const part = usePart('slider', props)
const field = useField(props)
const ui = useDefaults('Slider', props, { size: 'md' as ControlSize }, inheritFieldSize())
const config = useConfig()

const formatter = computed(() => new Intl.NumberFormat(config.i18n.locale.value, props.format))
const share = (value: number) => (props.max > props.min ? Math.min(Math.max((value - props.min) / (props.max - props.min), 0), 1) * 100 : 0)
const percent = computed(() => share(model.value))
const shown = computed(() => formatter.value.format(model.value))
const position = (value: number) => `${share(value)}%`
</script>

<template>
  <div
    v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value })"
    :class="$attrs.class"
    :style="[{ '--_fill': `${percent}%` }, $attrs.style as string]"
  >
    <input
      :id="field.id.value"
      v-model.number="model"
      v-bind="part('input', {}, { ...$attrs, class: undefined, style: undefined })"
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :disabled="field.disabled.value"
      :aria-label="label"
      :aria-labelledby="label ? undefined : field.labelledBy.value"
      :aria-describedby="field.describedBy.value"
      :aria-invalid="field.invalid.value ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      :aria-valuetext="format ? shown : undefined"
    />
    <output v-if="showValue" v-bind="part('value')" :for="field.id.value">{{ shown }}</output>
    <div v-if="marks" v-bind="part('marks')" aria-hidden="true">
      <span v-for="mark in marks" :key="mark" v-bind="part('mark')" :style="{ insetInlineStart: position(mark) }">{{ formatter.format(mark) }}</span>
    </div>
  </div>
</template>
