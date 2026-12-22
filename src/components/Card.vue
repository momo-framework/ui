<script setup lang="ts">
import { useDefaults } from '../composables/defaults.ts'
import { computed } from 'vue'
import { warnOnce } from '../composables/warn-once.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Space } from '../scale.ts'
import MLink from './Link.vue'

const props = withDefaults(defineProps<{
  title?: string
  description?: string
  variant?: 'outlined' | 'elevated' | 'filled'
  padding?: Space
  orientation?: 'vertical' | 'horizontal'
  interactive?: boolean
  as?: string | object
  href?: string
  to?: string | Record<string, unknown>
  level?: 2 | 3 | 4 | 5 | 6
  pt?: PassThrough<'root' | 'media' | 'header' | 'title' | 'link' | 'description' | 'actions' | 'body' | 'footer'>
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
const linked = computed(() => Boolean(props.href || props.to))
const clickable = computed(() => ui.value.interactive || linked.value)
const nativeTag = computed(() => typeof ui.value.as === 'string' && ['a', 'button'].includes(ui.value.as))
if (ui.value.interactive && !linked.value && !nativeTag.value) {
  warnOnce('card-interactive', '[Momo] An interactive MCard needs `href` or `to`, or `as="a"` or `as="button"`; otherwise the keyboard cannot reach it.')
}
</script>

<template>
  <component :is="ui.as" v-bind="part('root', { variant: ui.variant, padding: ui.padding, orientation: ui.orientation, interactive: clickable, linked })">
    <div v-if="$slots.media" v-bind="part('media')"><slot name="media" /></div>
    <div v-bind="part('body')">
      <header v-if="title || description || $slots.actions" v-bind="part('header')">
        <div>
          <component :is="`h${level}`" v-if="title" v-bind="part('title')">
            <MLink v-if="linked" v-bind="part('link')" :href="href" :to="to" tone="neutral" underline="none" :unstyled="part.unstyled.value">{{ title }}</MLink>
            <template v-else>{{ title }}</template>
          </component>
          <p v-if="description" v-bind="part('description')">{{ description }}</p>
        </div>
        <div v-if="$slots.actions" v-bind="part('actions')"><slot name="actions" /></div>
      </header>
      <slot />
      <footer v-if="$slots.footer" v-bind="part('footer')"><slot name="footer" /></footer>
    </div>
  </component>
</template>
