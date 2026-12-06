<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = defineProps<{
  keys?: string[]
  pt?: PassThrough<'root' | 'key'>
  unstyled?: boolean
}>()

defineSlots<{ default?: () => unknown }>()

const part = usePart('kbd', props)
</script>

<template>
  <span v-bind="part('root')" dir="ltr">
    <template v-if="keys">
      <kbd v-for="key in keys" :key="key" v-bind="part('key')">{{ key }}</kbd>
    </template>
    <kbd v-else v-bind="part('key')"><slot /></kbd>
  </span>
</template>
