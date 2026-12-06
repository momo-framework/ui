<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = defineProps<{
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>()

const part = usePart('spacer', props)
</script>

<template>
  <div v-bind="part('root')" aria-hidden="true" />
</template>
