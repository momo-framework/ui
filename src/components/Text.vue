<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  as?: string
  size?: 'xs' | 'sm' | 'md' | 'lg'
  tone?: 'default' | 'muted' | 'subtle' | 'primary' | 'positive' | 'negative' | 'warning' | 'info'
  weight?: 'regular' | 'medium' | 'strong'
  mono?: boolean
  numeric?: boolean
  truncate?: boolean | number
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { as: 'p', size: 'md', tone: 'default', weight: 'regular' })

defineSlots<{
  default?: () => unknown
}>()

const part = usePart('text', props)
</script>

<template>
  <component
    :is="as"
    v-bind="part('root', { size, tone, weight, mono, numeric, truncate: truncate === true, clamp: typeof truncate === 'number' })"
    :style="typeof truncate === 'number' ? { '--_lines': truncate } : undefined"
  >
    <slot />
  </component>
</template>
