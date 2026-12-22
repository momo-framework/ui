<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { useOverflow } from '../composables/overflow.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import ScrollBars from './ScrollBars.vue'
import type { ScrollBarsType } from './ScrollBars.vue'

const props = withDefaults(defineProps<{
  orientation?: 'vertical' | 'horizontal' | 'both'
  maxHeight?: string
  scrollbar?: 'overlay' | 'thin' | 'hidden' | 'native'
  type?: ScrollBarsType
  label?: string
  as?: string
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { orientation: 'vertical', scrollbar: 'overlay', type: 'hover', as: 'div' })

defineSlots<{ default?: () => unknown }>()

const part = usePart('scroll-area', props)
const root = useTemplateRef<HTMLElement>('root')
const scrollable = ref(false)
const overlay = computed(() => props.scrollbar === 'overlay' && !part.unstyled.value)

useOverflow(() => root.value as HTMLElement, () => {
  const element = root.value as HTMLElement
  scrollable.value = element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth
})

const classes = { overlay: '', thin: 'm-scrollbar', hidden: 'm-scrollbar-none', native: '' }
</script>

<template>
  <component
    :is="as"
    ref="root"
    v-bind="part('root', { orientation, scrollable }, { class: part.styled(classes[scrollbar]) || undefined })"
    :style="{ maxBlockSize: maxHeight }"
    :tabindex="scrollable ? 0 : undefined"
    :role="label ? 'region' : undefined"
    :aria-label="label"
  >
    <slot />
    <ScrollBars v-if="overlay" :type="type" :as="as === 'ul' || as === 'ol' ? 'li' : 'div'" />
  </component>
</template>
