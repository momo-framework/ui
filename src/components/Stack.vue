<script setup lang="ts">
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Align, Justify, Space } from '../scale.ts'

const props = withDefaults(defineProps<{
  as?: string
  direction?: 'column' | 'row' | 'column-reverse' | 'row-reverse'
  gap?: Space
  align?: Align
  justify?: Justify
  wrap?: boolean
  inline?: boolean
  grow?: boolean
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { as: undefined, direction: undefined, gap: undefined, align: undefined, justify: undefined, wrap: undefined, inline: undefined, grow: undefined })

defineSlots<{ default?: () => unknown }>()

const ui = useDefaults('Stack', props, { as: 'div', direction: 'column', gap: 'md', align: 'stretch', justify: 'start', wrap: false, inline: false, grow: false })
const part = usePart('stack', props)
</script>

<template>
  <component :is="ui.as" v-bind="part('root', { direction: ui.direction, gap: ui.gap, align: ui.align, justify: ui.justify, wrap: ui.wrap, inline: ui.inline, grow: ui.grow })">
    <slot />
  </component>
</template>
