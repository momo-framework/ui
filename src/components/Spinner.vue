<script setup lang="ts">
import type { ControlSize } from '../scale.ts'
import { useT } from '../state/kit.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = defineProps<{
  size?: ControlSize
  label?: string
  decorative?: boolean
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>()

const part = usePart('spinner', props)
const t = useT()
</script>

<template>
  <span v-bind="part('root', { size: size ?? 'md' })" :role="decorative ? undefined : 'status'" :aria-hidden="decorative || undefined" :aria-label="decorative ? undefined : label ?? t('loading')">
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.5" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
    </svg>
  </span>
</template>
