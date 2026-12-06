<script setup lang="ts">
import { onMounted, onUpdated, ref } from 'vue'
import { inlineStep } from '../composables/direction.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  label: string
  orientation?: 'horizontal' | 'vertical'
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { orientation: 'horizontal' })

defineSlots<{
  default?: () => unknown
}>()

const part = usePart('toolbar', props)
const root = ref<HTMLElement>()
let current = 0

const ITEM = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]'

const items = () => [...(root.value as HTMLElement).querySelectorAll<HTMLElement>(ITEM)]
  .filter(el => !el.closest('[inert], [hidden], [role="menu"], [role="listbox"], [role="dialog"]') && el.getAttribute('aria-hidden') !== 'true')

function settle(index = current) {
  const list = items()
  current = Math.min(Math.max(index, 0), Math.max(list.length - 1, 0))
  list.forEach((el, at) => el.setAttribute('tabindex', at === current ? '0' : '-1'))
}

function step(by: number) {
  const list = items()
  if (list.length === 0) {
    return
  }
  settle((current + by + list.length) % list.length)
  list[current]?.focus()
}

function onKey(event: KeyboardEvent) {
  if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]')) {
    return
  }
  const vertical = props.orientation === 'vertical'
  const by = vertical
    ? ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[event.key] ?? 0
    : inlineStep(event, event.currentTarget as Element)
  if (by !== 0) {
    event.preventDefault()
    step(by)
  }
  else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    const list = items()
    settle(event.key === 'Home' ? 0 : list.length - 1)
    list[current]?.focus()
  }
}

function onFocus(event: FocusEvent) {
  const index = items().indexOf(event.target as HTMLElement)
  if (index >= 0) {
    settle(index)
  }
}

onMounted(() => settle())
onUpdated(() => settle())
</script>

<template>
  <div ref="root" v-bind="part('root', { orientation })" role="toolbar" :aria-label="label" :aria-orientation="orientation" @keydown="onKey" @focusin="onFocus">
    <slot />
  </div>
</template>
