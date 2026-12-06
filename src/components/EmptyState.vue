<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = defineProps<{
  title: string
  description?: string
  pt?: PassThrough<'root' | 'icon' | 'title' | 'description' | 'actions'>
  unstyled?: boolean
}>()

defineSlots<{
  icon?: () => unknown
  actions?: () => unknown
}>()

const part = usePart('empty', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
</script>

<template>
  <div v-enter="{ preset: 'fade-down', stagger: 0.04 }" v-bind="part('root')">
    <span v-if="$slots.icon" v-bind="part('icon')" aria-hidden="true"><slot name="icon" /></span>
    <p v-bind="part('title')">{{ title }}</p>
    <p v-if="description" v-bind="part('description')">{{ description }}</p>
    <div v-if="$slots.actions" v-bind="part('actions')"><slot name="actions" /></div>
  </div>
</template>
