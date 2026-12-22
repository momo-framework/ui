<script setup lang="ts">
import { inheritFieldSize, useEmptyWhen, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'

const props = withDefaults(defineProps<{
  label?: string
  ariaLabel?: string
  id?: string
  size?: ControlSize
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'track' | 'thumb' | 'label'>
  unstyled?: boolean
}>(), { size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<boolean>({ default: false })
useEmptyWhen(() => model.value === false)
const part = usePart('switch', props)
const field = useField(props)
const ui = useDefaults('Switch', props, { size: 'md' as ControlSize }, inheritFieldSize())
</script>

<template>
  <label v-bind="part('root', { size: ui.size, checked: model, disabled: field.disabled.value, invalid: field.invalid.value })">
    <button
      :id="field.id.value"
      v-bind="part('track', { checked: model })"
      type="button"
      role="switch"
      :aria-label="ariaLabel"
      :aria-checked="model"
      :aria-invalid="field.invalid.value ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      :aria-describedby="field.describedBy.value"
      :disabled="field.disabled.value"
      @click="model = !model"
    >
      <span v-bind="part('thumb')" aria-hidden="true" />
    </button>
    <span v-if="label || $slots.default" v-bind="part('label')"><slot>{{ label }}</slot></span>
  </label>
</template>
