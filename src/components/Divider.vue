<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  orientation?: 'horizontal' | 'vertical'
  align?: 'start' | 'center'
  pt?: PassThrough<'root' | 'label'>
  unstyled?: boolean
}>(), { orientation: 'horizontal', align: 'start' })

defineSlots<{ default?: () => unknown }>()

const part = usePart('divider', props)
</script>

<template>
  <div
    v-bind="part('root', { orientation, align, labelled: Boolean($slots.default) })"
    role="separator"
    :aria-orientation="orientation === 'vertical' ? 'vertical' : undefined"
  >
    <span v-if="$slots.default && orientation === 'horizontal'" v-bind="part('label')"><slot /></span>
  </div>
</template>
