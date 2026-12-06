<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  side?: 'start' | 'end'
  failed?: boolean
  pt?: PassThrough<'root' | 'body' | 'extra' | 'footer'>
  unstyled?: boolean
}>(), { side: 'start' })

defineSlots<{
  default?: () => unknown
  extra?: () => unknown
  footer?: () => unknown
}>()

const part = usePart('message', props)
</script>

<template>
  <div v-bind="part('root', { side, failed })">
    <div v-bind="part('body')"><slot /></div>
    <div v-if="$slots.extra" v-bind="part('extra')"><slot name="extra" /></div>
    <div v-if="$slots.footer" v-bind="part('footer')"><slot name="footer" /></div>
  </div>
</template>
