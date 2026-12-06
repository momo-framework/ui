<script setup lang="ts" generic="T extends string | number | boolean">
import { useId } from 'vue'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

export interface RadioOption<V> {
  value: V
  label: string
  description?: string
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  options: RadioOption<T>[]
  orientation?: 'vertical' | 'horizontal'
  name?: string
  label?: string
  id?: string
  size?: ControlSize
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'item' | 'input' | 'control' | 'text' | 'label' | 'description'>
  unstyled?: boolean
}>(), { size: undefined, orientation: 'vertical', invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<T | null>({ default: null })

defineSlots<{
  option?: (props: { option: RadioOption<T>, checked: boolean }) => unknown
}>()

const part = usePart('radio-group', props)
const field = useField(props)
const ui = useDefaults('RadioGroup', props, { size: 'md' as ControlSize }, inheritFieldSize())
const own = useId()
</script>

<template>
  <div
    :id="field.id.value"
    v-bind="part('root', { size: ui.size, orientation, invalid: field.invalid.value, disabled: field.disabled.value })"
    role="radiogroup"
    :aria-label="label"
    :aria-labelledby="label ? undefined : field.labelledBy.value"
    :aria-describedby="field.describedBy.value"
    :aria-invalid="field.invalid.value ? 'true' : undefined"
    :aria-required="field.required.value ? 'true' : undefined"
  >
    <label
      v-for="option in options"
      :key="String(option.value)"
      v-bind="part('item', { checked: option.value === model, disabled: field.disabled.value || option.disabled })"
    >
      <input
        v-bind="part('input')"
        type="radio"
        :name="name ?? own"
        :value="String(option.value)"
        :checked="option.value === model"
        :disabled="field.disabled.value || option.disabled"
        :required="field.required.value"
        @change="model = option.value"
      />
      <span v-bind="part('control')" aria-hidden="true" />
      <span v-bind="part('text')">
        <slot name="option" :option="option" :checked="option.value === model">
          <span v-bind="part('label')">{{ option.label }}</span>
          <span v-if="option.description" v-bind="part('description')">{{ option.description }}</span>
        </slot>
      </span>
    </label>
  </div>
</template>
