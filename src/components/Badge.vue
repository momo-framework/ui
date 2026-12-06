<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Tone } from '../composables/toast.ts'

const props = withDefaults(defineProps<{
  tone?: Tone
  variant?: 'soft' | 'solid' | 'outline'
  dot?: boolean
  pt?: PassThrough<'root' | 'dot'>
  unstyled?: boolean
}>(), { tone: 'neutral', variant: 'soft' })

const part = usePart('badge', props)
</script>

<template>
  <span v-bind="part('root', { tone, variant })">
    <span v-if="dot" v-bind="part('dot')" aria-hidden="true" />
    <slot />
  </span>
</template>
