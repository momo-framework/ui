<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  ratio?: number
  as?: string
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { ratio: 16 / 9, as: 'div' })

defineSlots<{ default?: () => unknown }>()

const part = usePart('aspect-ratio', props)
</script>

<template>
  <component :is="as" v-bind="part('root')" :style="{ aspectRatio: String(ratio) }">
    <slot />
  </component>
</template>
