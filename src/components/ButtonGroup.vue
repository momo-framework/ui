<script setup lang="ts">
import { computed, provide, ref } from 'vue'
import { ACTIONS_HOST } from '../state/actions.ts'
import { provideDefaults } from '../state/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Tone } from '../state/toast.ts'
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
const fitted = ref(false)
provide(ACTIONS_HOST, () => {
  fitted.value = true
})
provideDefaults(() => ({ Button: shared.value, ToggleButton: shared.value }))
</script>

<template>
  <div v-bind="part('root', { orientation, attached, fitted })" role="group" :aria-label="label">
    <slot />
  </div>
</template>
