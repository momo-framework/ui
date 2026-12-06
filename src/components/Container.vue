<script setup lang="ts">
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ContainerSize, Space } from '../scale.ts'

const props = withDefaults(defineProps<{
  as?: string
  size?: ContainerSize
  padding?: Space
  fill?: boolean
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { as: undefined, size: undefined, padding: undefined, fill: undefined })

defineSlots<{ default?: () => unknown }>()

const ui = useDefaults('Container', props, { as: 'div', size: 'lg', padding: 'lg', fill: false })
const part = usePart('container', props)
</script>

<template>
  <component :is="ui.as" v-bind="part('root', { size: ui.size, padding: ui.padding, fill: ui.fill })">
    <slot />
  </component>
</template>
