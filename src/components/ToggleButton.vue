<script setup lang="ts">
import { useDefaults } from '../composables/defaults.ts'
import type { ControlSize } from '../scale.ts'
import type { Tone } from '../composables/toast.ts'
import type { PassThrough } from '../pt.ts'
import Button from './Button.vue'

const props = withDefaults(defineProps<{
  size?: ControlSize
  tone?: Tone
  disabled?: boolean
  square?: boolean
  pt?: PassThrough<'root' | 'label' | 'leading' | 'trailing' | 'spinner'>
  unstyled?: boolean
}>(), { size: undefined, tone: undefined })

const pressed = defineModel<boolean>('pressed', { default: false })

defineSlots<{ default?: () => unknown, leading?: () => unknown, trailing?: () => unknown }>()

const ui = useDefaults('ToggleButton', props, { size: 'md' as ControlSize, tone: 'neutral' as Tone })
</script>

<template>
  <Button
    :size="ui.size"
    :tone="ui.tone"
    :variant="pressed ? 'soft' : 'ghost'"
    :disabled="disabled"
    :square="square"
    :pt="pt"
    :unstyled="unstyled"
    :aria-pressed="pressed ? 'true' : 'false'"
    :data-pressed="pressed ? '' : undefined"
    @click="pressed = !pressed"
  >
    <template v-if="$slots.leading" #leading><slot name="leading" /></template>
    <slot />
    <template v-if="$slots.trailing" #trailing><slot name="trailing" /></template>
  </Button>
</template>
