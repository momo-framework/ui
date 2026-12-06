<script setup lang="ts">
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Space } from '../scale.ts'

const props = withDefaults(defineProps<{
  as?: string
  side?: 'start' | 'end'
  asideWidth?: string
  contentMin?: string
  gap?: Space
  align?: 'start' | 'center' | 'end' | 'stretch'
  sticky?: boolean
  fill?: boolean
  pt?: PassThrough<'root' | 'aside' | 'main'>
  unstyled?: boolean
}>(), { as: undefined, side: undefined, asideWidth: undefined, contentMin: undefined, gap: undefined, align: undefined, sticky: undefined, fill: undefined })

const slots = defineSlots<{ default?: () => unknown, aside?: () => unknown }>()

const ui = useDefaults('Split', props, { as: 'div', side: 'start', gap: 'lg', align: 'start', sticky: false, fill: false })
const part = usePart('split', props)
</script>

<template>
  <component
    :is="ui.as"
    v-bind="part('root', { side: ui.side, gap: ui.gap, align: ui.align, sticky: ui.sticky, fill: ui.fill })"
    :style="{ '--_aside': ui.asideWidth, '--_content': ui.contentMin }"
  >
    <div v-if="slots.aside && ui.side === 'start'" v-bind="part('aside')"><slot name="aside" /></div>
    <div v-bind="part('main')"><slot /></div>
    <div v-if="slots.aside && ui.side === 'end'" v-bind="part('aside')"><slot name="aside" /></div>
  </component>
</template>
