<script setup lang="ts">
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Space } from '../scale.ts'

const props = withDefaults(defineProps<{
  title?: string
  description?: string
  variant?: 'outlined' | 'elevated' | 'filled'
  padding?: Space
  orientation?: 'vertical' | 'horizontal'
  interactive?: boolean
  as?: string | object
  level?: 2 | 3 | 4 | 5 | 6
  pt?: PassThrough<'root' | 'media' | 'header' | 'title' | 'description' | 'actions' | 'body' | 'footer'>
  unstyled?: boolean
}>(), { variant: undefined, padding: undefined, orientation: undefined, interactive: undefined, as: undefined, level: 3 })

defineSlots<{
  default?: () => unknown
  media?: () => unknown
  actions?: () => unknown
  footer?: () => unknown
}>()

const ui = useDefaults('Card', props, { variant: 'outlined', padding: 'lg', orientation: 'vertical', interactive: false, as: 'article' as string | object })
const part = usePart('card', props)
</script>

<template>
  <component :is="ui.as" v-bind="part('root', { variant: ui.variant, padding: ui.padding, orientation: ui.orientation, interactive: ui.interactive })">
    <div v-if="$slots.media" v-bind="part('media')"><slot name="media" /></div>
    <div v-bind="part('body')">
      <header v-if="title || description || $slots.actions" v-bind="part('header')">
        <div>
          <component :is="`h${level}`" v-if="title" v-bind="part('title')">{{ title }}</component>
          <p v-if="description" v-bind="part('description')">{{ description }}</p>
        </div>
        <div v-if="$slots.actions" v-bind="part('actions')"><slot name="actions" /></div>
      </header>
      <slot />
      <footer v-if="$slots.footer" v-bind="part('footer')"><slot name="footer" /></footer>
    </div>
  </component>
</template>
