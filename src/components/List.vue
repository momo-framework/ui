<script setup lang="ts" generic="T extends ListItem">
import type { IconProp } from '../icons/types.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Icon from './Icon.vue'

export interface ListItem {
  key: string | number
  title: string
  description?: string
  icon?: IconProp
}

const props = defineProps<{
  items: T[]
  label?: string
  pt?: PassThrough<'root' | 'item' | 'icon' | 'body' | 'title' | 'description' | 'actions'>
  unstyled?: boolean
}>()

const slots = defineSlots<{
  title?: (props: { item: T }) => unknown
  description?: (props: { item: T }) => unknown
  actions?: (props: { item: T }) => unknown
}>()

const part = usePart('list', props)
</script>

<template>
  <ul v-bind="part('root')" :aria-label="label">
    <li v-for="item in items" :key="item.key" v-bind="part('item')">
      <span v-if="item.icon" v-bind="part('icon')"><Icon :name="item.icon" /></span>
      <span v-bind="part('body')">
        <span v-bind="part('title')"><slot name="title" :item="item">{{ item.title }}</slot></span>
        <span v-if="item.description || slots.description" v-bind="part('description')"><slot name="description" :item="item">{{ item.description }}</slot></span>
      </span>
      <span v-if="slots.actions" v-bind="part('actions')"><slot name="actions" :item="item" /></span>
    </li>
  </ul>
</template>
