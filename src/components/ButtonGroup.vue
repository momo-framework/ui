<script setup lang="ts">
import { computed } from 'vue'
import { provideDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Tone } from '../composables/toast.ts'
import type { ControlSize } from '../scale.ts'
import type { ButtonProps } from './Button.vue'

const props = withDefaults(defineProps<{
  size?: ControlSize
  variant?: ButtonProps['variant']
  tone?: Tone
  orientation?: 'horizontal' | 'vertical'
  attached?: boolean
  label?: string
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { orientation: 'horizontal', attached: true })

defineSlots<{ default?: () => unknown }>()

const part = usePart('button-group', props)
const shared = computed(() => Object.fromEntries(Object.entries({ size: props.size, variant: props.variant, tone: props.tone }).filter(([, value]) => value !== undefined)))
provideDefaults(() => ({ Button: shared.value, ToggleButton: shared.value }))
</script>

<template>
  <div v-bind="part('root', { orientation, attached })" role="group" :aria-label="label">
    <slot />
  </div>
</template>
