<script setup lang="ts">
import { useField } from '../composables/field.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  label?: string
  id?: string
  disabled?: boolean
  pt?: PassThrough<'root' | 'track' | 'thumb' | 'label'>
  unstyled?: boolean
}>(), { disabled: undefined })

const model = defineModel<boolean>({ default: false })
const part = usePart('switch', props)
const field = useField(props)
</script>

<template>
  <label v-bind="part('root', { checked: model, disabled: field.disabled.value })">
    <button
      :id="field.id.value"
      v-bind="part('track', { checked: model })"
      type="button"
      role="switch"
      :aria-checked="model"
      :aria-describedby="field.describedBy.value"
      :disabled="field.disabled.value"
      @click="model = !model"
    >
      <span v-bind="part('thumb')" aria-hidden="true" />
    </button>
    <span v-if="label || $slots.default" v-bind="part('label')"><slot>{{ label }}</slot></span>
  </label>
</template>
