<script setup lang="ts">
import { computed } from 'vue'
import { useT } from '../config.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{
  total: number
  pageSize?: number
  siblings?: number
  pt?: PassThrough<'root' | 'range' | 'list' | 'page' | 'gap' | 'previous' | 'next'>
  unstyled?: boolean
}>(), { pageSize: 20, siblings: 1 })

const page = defineModel<number>('page', { default: 1 })
const part = usePart('pagination', props)
const t = useT()

const whole = (value: number, fallback: number) => (Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : fallback)
const total = computed(() => whole(props.total, 0))
const size = computed(() => whole(props.pageSize, 0) || 20)
const siblings = computed(() => whole(props.siblings, 1))
const pages = computed(() => Math.max(1, Math.ceil(total.value / size.value)))
const current = computed(() => Math.min(pages.value, Math.max(1, Math.trunc(page.value) || 1)))
const from = computed(() => (total.value === 0 ? 0 : (current.value - 1) * size.value + 1))
const to = computed(() => Math.min(total.value, current.value * size.value))

const items = computed<(number | 'gap')[]>(() => {
  const last = pages.value
  const start = Math.max(2, current.value - siblings.value)
  const end = Math.min(last - 1, current.value + siblings.value)
  const out: (number | 'gap')[] = [1]
  if (start > 2) {
    out.push(start === 3 ? 2 : 'gap')
  }
  for (let i = start; i <= end; i++) {
    out.push(i)
  }
  if (end < last - 1) {
    out.push(end === last - 2 ? last - 1 : 'gap')
  }
  if (last > 1) {
    out.push(last)
  }
  return out
})

const go = (to: number) => (page.value = Math.min(pages.value, Math.max(1, to)))
</script>

<template>
  <nav v-bind="part('root')" :aria-label="t('page')">
    <span v-bind="part('range')" aria-live="polite"><bdi>{{ t('range', { from, to, total }) }}</bdi></span>
    <ul v-bind="part('list')">
      <li>
        <button v-bind="part('previous')" type="button" :disabled="current <= 1" :aria-label="t('previous')" @click="go(current - 1)">
          <Icon :name="ICON.chevronLeft" />
        </button>
      </li>
      <li v-for="(item, index) in items" :key="`${item}-${index}`">
        <span v-if="item === 'gap'" v-bind="part('gap')" aria-hidden="true">…</span>
        <button
          v-else
          v-bind="part('page', { current: item === current })"
          type="button"
          :aria-current="item === current ? 'page' : undefined"
          :aria-label="`${t('page')} ${item}`"
          @click="go(item)"
        >
          {{ item }}
        </button>
      </li>
      <li>
        <button v-bind="part('next')" type="button" :disabled="current >= pages" :aria-label="t('next')" @click="go(current + 1)">
          <Icon :name="ICON.chevronRight" />
        </button>
      </li>
    </ul>
  </nav>
</template>
