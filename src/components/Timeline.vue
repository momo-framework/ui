<script setup lang="ts">
import type { Tone } from '../composables/toast.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

export interface TimelineItem {
  id: string | number
  title: string
  description?: string
  time?: string
  datetime?: string
  tone?: Tone
}

const props = defineProps<{
  items: TimelineItem[]
  pt?: PassThrough<'root' | 'item' | 'marker' | 'content' | 'header' | 'title' | 'time' | 'description' | 'details'>
  unstyled?: boolean
}>()

defineSlots<{
  item?: (props: { item: TimelineItem }) => unknown
  details?: (props: { item: TimelineItem }) => unknown
}>()

const part = usePart('timeline', props)
</script>

<template>
  <ol v-bind="part('root')">
    <li v-for="item in items" :key="item.id" v-bind="part('item', { tone: item.tone ?? 'neutral' })">
      <span v-bind="part('marker')" aria-hidden="true" />
      <div v-bind="part('content')">
        <slot name="item" :item="item">
          <div v-bind="part('header')">
            <span v-bind="part('title')">{{ item.title }}</span>
            <time v-if="item.time" v-bind="part('time')" :datetime="item.datetime">{{ item.time }}</time>
          </div>
          <p v-if="item.description" v-bind="part('description')">{{ item.description }}</p>
        </slot>
        <div v-if="$slots.details" v-bind="part('details')">
          <slot name="details" :item="item" />
        </div>
      </div>
    </li>
  </ol>
</template>
