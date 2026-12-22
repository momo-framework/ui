<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { useT } from '../config.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { Tone } from '../composables/toast.ts'
import type { IconData } from '../icons/types.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'
import SystemGlyph from './SystemGlyph.vue'

const props = withDefaults(defineProps<{
  tone?: Tone
  title?: string
  dismissible?: boolean
  pt?: PassThrough<'root' | 'icon' | 'content' | 'title' | 'description' | 'actions' | 'close'>
  unstyled?: boolean
}>(), { tone: 'info' })

const emit = defineEmits<{ dismiss: [] }>()

defineSlots<{
  default?: () => unknown
  icon?: () => unknown
  actions?: () => unknown
}>()

const part = usePart('alert', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const t = useT()

const GLYPH: Record<Tone, IconData> = { primary: ICON.info, neutral: ICON.info, info: ICON.info, positive: ICON.circleCheck, warning: ICON.triangleAlert, negative: ICON.circleAlert }
</script>

<template>
  <div v-enter="'fade-down'" v-bind="part('root', { tone })" :role="tone === 'negative' || tone === 'warning' ? 'alert' : 'status'">
    <span v-bind="part('icon')" aria-hidden="true">
      <slot name="icon"><Icon :name="GLYPH[tone]" /></slot>
    </span>
    <div v-bind="part('content')">
      <p v-if="title" v-bind="part('title')">{{ title }}</p>
      <div v-if="$slots.default" v-bind="part('description')"><slot /></div>
      <div v-if="$slots.actions" v-bind="part('actions')"><slot name="actions" /></div>
    </div>
    <button v-if="dismissible" v-bind="part('close')" type="button" :aria-label="t('dismiss')" @click="emit('dismiss')">
      <SystemGlyph name="close" />
    </button>
  </div>
</template>
