<script setup lang="ts">
import { computed } from 'vue'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

export type HeadingSize = 'sm' | 'md' | 'lg' | 'xl' | 'xxl'

const props = withDefaults(defineProps<{
  level?: 1 | 2 | 3 | 4 | 5 | 6
  size?: HeadingSize
  truncate?: boolean
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { level: 2, size: undefined })

defineSlots<{
  default?: () => unknown
}>()

const BY_LEVEL: Record<number, HeadingSize> = { 1: 'xxl', 2: 'xl', 3: 'lg', 4: 'md', 5: 'sm', 6: 'sm' }

const part = usePart('heading', props)
const shown = computed(() => props.size ?? BY_LEVEL[props.level])
</script>

<template>
  <component :is="`h${level}`" v-bind="part('root', { size: shown, truncate })">
    <slot />
  </component>
</template>
