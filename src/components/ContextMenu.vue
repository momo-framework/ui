<script setup lang="ts">
import { ref, watch } from 'vue'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Menu from './Menu.vue'
import type { MenuItem } from './Menu.vue'

const props = defineProps<{
  items: MenuItem[]
  label?: string
  disabled?: boolean
  pt?: PassThrough<'root' | 'anchor'>
  unstyled?: boolean
}>()

defineSlots<{
  default?: () => unknown
}>()

const part = usePart('context-menu', props)
const menu = ref<InstanceType<typeof Menu>>()
const point = ref({ x: 0, y: 0 })
let previous: HTMLElement | null = null

function place(event: MouseEvent) {
  const keyboard = event.clientX === 0 && event.clientY === 0
  if (keyboard && event.target instanceof Element) {
    const box = event.target.getBoundingClientRect()
    return { x: box.left, y: box.bottom }
  }
  return { x: event.clientX, y: event.clientY }
}

function openAt(event: MouseEvent) {
  if (props.disabled || props.items.length === 0) {
    return
  }
  event.preventDefault()
  previous = document.activeElement as HTMLElement | null
  point.value = place(event)
  void menu.value?.show()
}

watch(() => menu.value?.open, (open, was) => {
  if (was && !open && previous?.isConnected) {
    previous.focus({ preventScroll: true })
    previous = null
  }
})

defineExpose({ openAt, close: () => menu.value?.close(false) })
</script>

<template>
  <div v-bind="part('root', { disabled })" @contextmenu="openAt">
    <slot />
    <Menu
      ref="menu"
      :items="items"
      :label="label"
      placement="bottom-start"
      :unstyled="unstyled"
      :pt="{ root: { style: { position: 'fixed', top: `${point.y}px`, left: `${point.x}px`, inlineSize: '0', blockSize: '0' } } }"
    >
      <template #trigger>
        <span v-bind="part('anchor')" />
      </template>
    </Menu>
  </div>
</template>
