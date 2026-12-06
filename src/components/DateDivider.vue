<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  label: string
  datetime?: string
  tone?: 'neutral' | 'primary'
  pt?: PassThrough<'root' | 'label'>
  unstyled?: boolean
}>(), { datetime: undefined, tone: 'neutral' })

const part = usePart('date-divider', props)
</script>

<template>
  <div v-bind="part('root', { tone })" role="separator" :aria-label="label">
    <time v-if="datetime" v-bind="part('label')" :datetime="datetime">{{ label }}</time>
    <span v-else v-bind="part('label')">{{ label }}</span>
  </div>
</template>
