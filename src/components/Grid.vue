<script setup lang="ts">
import { computed } from 'vue'
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Align, Space } from '../scale.ts'

const props = withDefaults(defineProps<{
  as?: string
  columns?: number | string
  min?: string
  fit?: boolean
  gap?: Space
  rowGap?: Space
  align?: Align
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { as: undefined, columns: undefined, min: undefined, fit: undefined, gap: undefined, rowGap: undefined, align: undefined })

defineSlots<{ default?: () => unknown }>()

const ui = useDefaults('Grid', props, { as: 'div', columns: 1 as number | string, fit: false, gap: 'md', align: 'stretch' })
const part = usePart('grid', props)

const template = computed(() => {
  if (ui.value.min) {
    const fill = ui.value.fit ? 'auto-fit' : 'auto-fill'
    const least = `min(${ui.value.min}, 100%)`
    return typeof props.columns === 'number' && props.columns > 1
      ? `repeat(${fill}, minmax(max(${least}, calc((100% - ${props.columns - 1} * var(--_gap)) / ${props.columns})), 1fr))`
      : `repeat(${fill}, minmax(${least}, 1fr))`
  }
  const columns = ui.value.columns
  return typeof columns === 'number' ? `repeat(${columns}, minmax(0, 1fr))` : columns
})
</script>

<template>
  <component
    :is="ui.as"
    v-bind="part('root', { gap: ui.gap, rowGap: ui.rowGap ?? ui.gap, align: ui.align })"
    :style="{ '--_columns': template }"
  >
    <slot />
  </component>
</template>
