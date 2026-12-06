<script setup lang="ts">
import { computed } from 'vue'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  as?: string
  focusable?: boolean
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { as: 'span' })

defineSlots<{ default?: () => unknown }>()

const part = usePart('visually-hidden', props)
const hidden = computed(() => (props.focusable ? 'm-visually-hidden-focusable' : 'm-visually-hidden'))
</script>

<template>
  <component :is="as" v-bind="part('root', { focusable }, { class: hidden })">
    <slot />
  </component>
</template>
