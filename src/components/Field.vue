<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { computed, useId } from 'vue'
import { useT } from '../config.ts'
import { provideField } from '../composables/field.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'

const props = defineProps<{
  label?: string
  hint?: string
  error?: string | null
  required?: boolean
  optional?: boolean
  disabled?: boolean
  size?: ControlSize
  id?: string
  pt?: PassThrough<'root' | 'label' | 'marker' | 'control' | 'hint' | 'error'>
  unstyled?: boolean
}>()

const slots = defineSlots<{
  default?: (props: { id: string, invalid: boolean, describedBy: string | undefined }) => unknown
  label?: () => unknown
  hint?: () => unknown
}>()

const part = usePart('field', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const t = useT()
const own = useId()
const id = computed(() => props.id ?? own)
const invalid = computed(() => Boolean(props.error))
const describedBy = computed(() => (invalid.value ? `${id.value}-error` : props.hint ? `${id.value}-hint` : undefined))

provideField({
  id,
  describedBy,
  labelledBy: computed(() => (props.label || slots.label ? `${id.value}-label` : undefined)),
  invalid,
  required: computed(() => props.required),
  disabled: computed(() => props.disabled),
  size: computed(() => props.size),
})
</script>

<template>
  <div v-bind="part('root', { invalid, disabled, required })">
    <label v-if="label || $slots.label" :id="`${id}-label`" v-bind="part('label')" :for="id">
      <slot name="label">{{ label }}</slot>
      <span v-if="required" v-bind="part('marker')" aria-hidden="true">*</span>
      <span v-else-if="optional" v-bind="part('marker')">{{ t('optional') }}</span>
    </label>
    <div v-bind="part('control')">
      <slot :id="id" :invalid="invalid" :described-by="describedBy" />
    </div>
    <p v-if="invalid" :id="`${id}-error`" v-enter="'fade-down'" v-bind="part('error')">{{ error }}</p>
    <p v-else-if="hint || $slots.hint" :id="`${id}-hint`" v-bind="part('hint')">
      <slot name="hint">{{ hint }}</slot>
    </p>
  </div>
</template>
