<script setup lang="ts">
import { ref } from 'vue'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  type?: 'text' | 'email' | 'tel' | 'url' | 'password' | 'search' | 'number' | 'date' | 'time' | 'datetime-local'
  size?: ControlSize
  id?: string
  invalid?: boolean
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'input' | 'leading' | 'trailing' | 'action'>
  unstyled?: boolean
}>(), { type: 'text', size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<string | number | null>()

defineSlots<{
  leading?: () => unknown
  trailing?: () => unknown
  action?: () => unknown
}>()

const LTR = new Set(['tel', 'email', 'url', 'number'])

const ui = useDefaults('Input', props, { size: 'md' as ControlSize }, inheritFieldSize())
const part = usePart('input', props)
const field = useField(props)
const input = ref<HTMLInputElement>()

defineExpose({ focus: () => input.value?.focus(), input })
</script>

<template>
  <div
    v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value, readonly, action: !!$slots.action })"
    :class="$attrs.class"
    :style="$attrs.style as string"
    :dir="LTR.has(type) ? 'ltr' : undefined"
  >
    <span v-if="$slots.leading" v-bind="part('leading')"><slot name="leading" /></span>
    <input
      :id="field.id.value"
      ref="input"
      v-model="model"
      v-bind="part('input', {}, { ...$attrs, class: undefined, style: undefined })"
      :type="type"
      :disabled="field.disabled.value"
      :readonly="readonly"
      :required="field.required.value"
      :aria-invalid="field.invalid.value ? 'true' : undefined"
      :aria-describedby="field.describedBy.value"
    />
    <span v-if="$slots.trailing" v-bind="part('trailing')"><slot name="trailing" /></span>
    <span v-if="$slots.action" v-bind="part('action')"><slot name="action" /></span>
  </div>
</template>
