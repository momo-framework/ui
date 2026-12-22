<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { vRipple } from '../directives/ripple.ts'
import { computed, useAttrs, watchEffect } from 'vue'
import { useDefaults } from '../state/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Tone } from '../state/toast.ts'
import type { ControlSize } from '../scale.ts'
import type { IconSource } from '../icons/types.ts'
import { warnOnce } from '../state/warn-once.ts'
import Glyph from './Glyph.vue'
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
  icon?: IconSource
  trailingIcon?: IconSource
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

const slots = defineSlots<{
  default?: () => unknown
  leading?: () => unknown
  trailing?: () => unknown
}>()

const ui = useDefaults('Button', props, { variant: 'solid' as NonNullable<ButtonProps['variant']>, tone: 'primary' as Tone, size: 'md' as ControlSize })
const part = usePart('button', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const attrs = useAttrs()
const iconOnly = computed(() => Boolean(props.icon ?? props.trailingIcon) && !slots.default)
const named = computed(() => Boolean(attrs['aria-label'] ?? attrs['aria-labelledby'] ?? attrs.title))
const native = computed(() => props.as === 'button')
const inactive = computed(() => props.disabled || props.loading)
const state = computed(() => ({
  variant: ui.value.variant,
  tone: ui.value.tone,
  size: ui.value.size,
  loading: props.loading,
  disabled: props.disabled,
  square: props.square || iconOnly.value,
  block: props.block,
}))

watchEffect(() => {
  if (iconOnly.value && !named.value) {
    warnOnce('button-icon-name', '[Momo] A Button with only an icon needs `aria-label`: a screen reader has nothing to say about it.')
  }
})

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
    <span v-if="$slots.leading || icon" v-bind="part('leading')"><slot name="leading"><Glyph v-if="icon" :source="icon" /></slot></span>
    <span v-if="$slots.default" v-bind="part('label')"><slot /></span>
    <span v-if="$slots.trailing || trailingIcon" v-bind="part('trailing')"><slot name="trailing"><Glyph v-if="trailingIcon" :source="trailingIcon" /></slot></span>
    <Spinner v-if="loading" v-enter v-bind="part('spinner')" size="sm" :unstyled="unstyled" />
  </component>
</template>
