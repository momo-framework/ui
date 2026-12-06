<script setup lang="ts">
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  side?: 'start' | 'end'
  author?: string
  time?: string
  datetime?: string
  pt?: PassThrough<'root' | 'avatar' | 'content' | 'header' | 'author' | 'time' | 'messages'>
  unstyled?: boolean
}>(), { side: 'start', author: undefined, time: undefined, datetime: undefined })

defineSlots<{
  default?: () => unknown
  avatar?: () => unknown
  author?: () => unknown
}>()

const part = usePart('message-group', props)
</script>

<template>
  <section v-bind="part('root', { side })" :aria-label="author">
    <div v-if="$slots.avatar" v-bind="part('avatar')"><slot name="avatar" /></div>
    <div v-bind="part('content')">
      <div v-if="author || time || $slots.author" v-bind="part('header')">
        <span v-if="author || $slots.author" v-bind="part('author')"><slot name="author">{{ author }}</slot></span>
        <time v-if="time" v-bind="part('time')" :datetime="datetime">{{ time }}</time>
      </div>
      <div v-bind="part('messages')"><slot /></div>
    </div>
  </section>
</template>
