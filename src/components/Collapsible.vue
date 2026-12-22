<script setup lang="ts">
import { useId } from 'vue'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{
  title?: string
  disabled?: boolean
  level?: 2 | 3 | 4 | 5 | 6
  region?: boolean
  pt?: PassThrough<'root' | 'heading' | 'trigger' | 'title' | 'indicator' | 'content' | 'inner'>
  unstyled?: boolean
}>(), { level: 3, region: true })

const open = defineModel<boolean>('open', { default: false })

defineSlots<{
  default?: () => unknown
  title?: () => unknown
}>()

const part = usePart('collapsible', props)
const id = useId()

function toggle() {
  open.value = !open.value
}
</script>

<template>
  <div v-bind="part('root', { open, disabled })">
    <component :is="`h${level}`" v-bind="part('heading')">
      <button
        :id="`${id}-trigger`"
        v-bind="part('trigger', { open })"
        type="button"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-controls="`${id}-content`"
        :disabled="disabled"
        @click="toggle"
      >
        <span v-bind="part('title')"><slot name="title">{{ title }}</slot></span>
        <Icon v-bind="part('indicator')" :name="ICON.chevronDown" />
      </button>
    </component>
    <div
      :id="`${id}-content`"
      v-bind="part('content', { open })"
      :role="region ? 'region' : undefined"
      :aria-labelledby="region ? `${id}-trigger` : undefined"
      :inert="!open"
    >
      <div v-bind="part('inner')"><slot /></div>
    </div>
  </div>
</template>
