<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  title?: string
  description?: string
  flush?: boolean
  fill?: boolean
  aside?: boolean
  as?: string
  level?: 2 | 3 | 4 | 5 | 6
  pt?: PassThrough<'root' | 'header' | 'title' | 'description' | 'actions' | 'content' | 'body' | 'footer'>
  unstyled?: boolean
}>(), { as: 'section', level: 3 })

defineSlots<{
  default?: () => unknown
  actions?: () => unknown
  footer?: () => unknown
}>()

const part = usePart('panel', props)
</script>

<template>
  <component :is="as" v-bind="part('root', { flush, fill, aside })">
    <header v-if="title || $slots.actions" v-bind="part('header')">
      <div>
        <component :is="`h${level}`" v-if="title" v-bind="part('title')">{{ title }}</component>
        <p v-if="description" v-bind="part('description')">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" v-bind="part('actions')"><slot name="actions" /></div>
    </header>
    <div v-if="aside" v-bind="part('content')">
      <div v-bind="part('body')"><slot /></div>
      <footer v-if="$slots.footer" v-bind="part('footer')"><slot name="footer" /></footer>
    </div>
    <template v-else>
      <div v-bind="part('body')"><slot /></div>
      <footer v-if="$slots.footer" v-bind="part('footer')"><slot name="footer" /></footer>
    </template>
  </component>
</template>
