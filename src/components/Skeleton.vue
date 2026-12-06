<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  lines?: number
  width?: string
  height?: string
  circle?: boolean
  pt?: PassThrough<'root' | 'line'>
  unstyled?: boolean
}>(), { lines: 1 })

const part = usePart('skeleton', props)
</script>

<template>
  <span v-bind="part('root', { circle })" :style="width ? { width } : undefined" aria-hidden="true">
    <span
      v-for="n in lines"
      :key="n"
      v-bind="part('line')"
      :style="{ width: lines > 1 && n === lines ? '60%' : width, height }"
    />
  </span>
</template>
