<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { vRipple } from '../directives/ripple.ts'
import { computed } from 'vue'
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Tone } from '../composables/toast.ts'
import type { ControlSize } from '../scale.ts'
import Spinner from './Spinner.vue'

export interface ButtonProps {
  variant?: 'solid' | 'soft' | 'outline' | 'ghost' | 'link'
  tone?: Tone
  size?: ControlSize
  type?: 'button' | 'submit' | 'reset'
  as?: string | object
  disabled?: boolean
  loading?: boolean
  square?: boolean
  block?: boolean
  pt?: PassThrough<'root' | 'label' | 'leading' | 'trailing' | 'spinner'>
  unstyled?: boolean
}

const props = withDefaults(defineProps<ButtonProps>(), {
  variant: undefined,
  tone: undefined,
  size: undefined,
  type: 'button',
  as: 'button',
})

defineSlots<{
  default?: () => unknown
  leading?: () => unknown
  trailing?: () => unknown
}>()

const ui = useDefaults('Button', props, { variant: 'solid' as NonNullable<ButtonProps['variant']>, tone: 'primary' as Tone, size: 'md' as ControlSize })
const part = usePart('button', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const native = computed(() => props.as === 'button')
const inactive = computed(() => props.disabled || props.loading)
const state = computed(() => ({
  variant: ui.value.variant,
  tone: ui.value.tone,
  size: ui.value.size,
  loading: props.loading,
  disabled: props.disabled,
  square: props.square,
  block: props.block,
}))

function guard(event: MouseEvent) {
  if (inactive.value) {
    event.preventDefault()
    event.stopImmediatePropagation()
  }
}
</script>

<template>
  <component
    :is="as"
    v-bind="part('root', state)"
    v-ripple
    :type="native ? type : undefined"
    :disabled="native ? inactive : undefined"
    :aria-disabled="!native && inactive ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    @click.capture="guard"
  >
    <span v-if="$slots.leading" v-bind="part('leading')"><slot name="leading" /></span>
    <span v-if="$slots.default" v-bind="part('label')"><slot /></span>
    <span v-if="$slots.trailing" v-bind="part('trailing')"><slot name="trailing" /></span>
    <Spinner v-if="loading" v-enter v-bind="part('spinner')" size="sm" :unstyled="unstyled" />
  </component>
</template>
