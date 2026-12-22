<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { computed, ref, watchEffect } from 'vue'
import { inheritFieldSize, useEmptyWhen, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'
import SystemGlyph from './SystemGlyph.vue'

const props = withDefaults(defineProps<{
  value?: unknown
  indeterminate?: boolean
  label?: string
  id?: string
  size?: ControlSize
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'input' | 'box' | 'label'>
  unstyled?: boolean
}>(), { size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<boolean | unknown[]>({ default: false })
const part = usePart('checkbox', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const field = useField(props)
const ui = useDefaults('Checkbox', props, { size: 'md' as ControlSize }, inheritFieldSize())
const input = ref<HTMLInputElement>()

const checked = computed(() => (Array.isArray(model.value) ? model.value.includes(props.value) : model.value))
useEmptyWhen(() => model.value === false)

watchEffect(() => {
  if (input.value) {
    input.value.indeterminate = props.indeterminate
  }
})

function toggle(event: Event) {
  const on = (event.target as HTMLInputElement).checked
  if (Array.isArray(model.value)) {
    model.value = on ? [...model.value, props.value] : model.value.filter(item => item !== props.value)
  }
  else {
    model.value = on
  }
}
</script>

<template>
  <label v-bind="part('root', { size: ui.size, checked, indeterminate, disabled: field.disabled.value, invalid: field.invalid.value })">
    <input
      :id="field.id.value"
      ref="input"
      v-bind="part('input')"
      type="checkbox"
      :checked="checked"
      :disabled="field.disabled.value"
      :required="field.required.value"
      :aria-invalid="field.invalid.value ? 'true' : undefined"
      :aria-describedby="field.describedBy.value"
      @change="toggle"
    />
    <span v-bind="part('box')" aria-hidden="true">
      <Icon v-if="indeterminate" v-enter="'pop'" :name="ICON.minus" />
      <SystemGlyph v-else-if="checked" v-enter="'pop'" name="check" />
    </span>
    <span v-if="label || $slots.default" v-bind="part('label')"><slot>{{ label }}</slot></span>
  </label>
</template>
