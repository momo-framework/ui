<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  orientation?: 'vertical' | 'horizontal' | 'both'
  maxHeight?: string
  scrollbar?: 'thin' | 'hidden' | 'native'
  label?: string
  as?: string
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { orientation: 'vertical', scrollbar: 'thin', as: 'div' })

defineSlots<{ default?: () => unknown }>()

const part = usePart('scroll-area', props)
const root = useTemplateRef<HTMLElement>('root')
const scrollable = ref(false)
let observer: ResizeObserver
let mutations: MutationObserver

function measure() {
  const el = root.value as HTMLElement
  scrollable.value = el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth
}

onMounted(() => {
  measure()
  observer = new ResizeObserver(measure)
  observer.observe(root.value as HTMLElement)
  mutations = new MutationObserver(measure)
  mutations.observe(root.value as HTMLElement, { childList: true, subtree: true, characterData: true })
})

onBeforeUnmount(() => {
  observer.disconnect()
  mutations.disconnect()
})

const classes = { thin: 'm-scrollbar', hidden: 'm-scrollbar-none', native: undefined }
</script>

<template>
  <component
    :is="as"
    ref="root"
    v-bind="part('root', { orientation, scrollable }, { class: classes[scrollbar] })"
    :style="{ maxBlockSize: maxHeight }"
    :tabindex="scrollable ? 0 : undefined"
    :role="label ? 'region' : undefined"
    :aria-label="label"
  >
    <slot />
  </component>
</template>
