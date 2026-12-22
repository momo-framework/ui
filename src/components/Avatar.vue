<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDefaults } from '../composables/defaults.ts'
import { useLang } from '../composables/locale.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  src?: string | null
  name: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  pt?: PassThrough<'root' | 'image' | 'initials'>
  unstyled?: boolean
}>(), { size: undefined, src: null })

const ui = useDefaults('Avatar', props, { size: 'md' as 'sm' | 'md' | 'lg' | 'xl' })
const part = usePart('avatar', props)
const failed = ref(false)
watch(() => props.src, () => (failed.value = false))

const lang = useLang({})
const graphemes = computed(() => new Intl.Segmenter(lang.value, { granularity: 'grapheme' }))
const initials = computed(() => props.name
  .split(/[\s\-]+/u)
  .filter(Boolean)
  .slice(0, 2)
  .map(word => ([...graphemes.value.segment(word)][0] as Intl.SegmentData).segment.toLocaleUpperCase(lang.value))
  .join(''))
</script>

<template>
  <span v-bind="part('root', { size: ui.size })">
    <img v-if="src && !failed" v-bind="part('image')" :src="src" :alt="name" @error="failed = true" />
    <span v-else v-bind="part('initials')" role="img" :aria-label="name">{{ initials }}</span>
  </span>
</template>
