<script setup lang="ts" generic="V extends string | number, Multiple extends boolean = false">
import { computed } from 'vue'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Collapsible from './Collapsible.vue'

export interface AccordionItem<T> {
  value: T
  title: string
  content?: string
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  items: AccordionItem<V>[]
  multiple?: Multiple & boolean
  variant?: 'separated' | 'contained' | 'plain'
  level?: 2 | 3 | 4 | 5 | 6
  pt?: PassThrough<'root' | 'item'>
  unstyled?: boolean
}>(), { variant: 'contained', level: 3 })

const model = defineModel<Multiple extends true ? V[] : V | null>({ default: null as never })

defineSlots<{
  item?: (scope: { item: AccordionItem<V>, open: boolean }) => unknown
  title?: (scope: { item: AccordionItem<V>, open: boolean }) => unknown
}>()

const REGION_LIMIT = 6

const part = usePart('accordion', props)

const opened = computed<V[]>(() => {
  const value = model.value as V | V[] | null
  return Array.isArray(value) ? value : value === null ? [] : [value]
})

const isOpen = (value: V) => opened.value.includes(value)

function setOpen(value: V, open: boolean) {
  const next = props.multiple ? (open ? [...opened.value, value] : opened.value.filter(v => v !== value)) : (open ? value : null)
  model.value = next as typeof model.value
}

function onKey(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  if (target.dataset.part !== 'trigger') {
    return
  }
  const triggers = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>(':scope > * > [data-part="heading"] > [data-part="trigger"]:not(:disabled)')]
  const at = triggers.indexOf(target as HTMLButtonElement)
  if (at < 0) {
    return
  }
  const moves: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: triggers.length - 1 }
  const next = moves[event.key]
  if (next === undefined) {
    return
  }
  event.preventDefault()
  ;(triggers.at(next % triggers.length) as HTMLElement).focus()
}
</script>

<template>
  <div v-bind="part('root', { variant, multiple })" @keydown="onKey">
    <Collapsible
      v-for="item in items"
      :key="String(item.value)"
      v-bind="part('item')"
      :open="isOpen(item.value)"
      :title="item.title"
      :disabled="item.disabled"
      :level="level"
      :region="items.length <= REGION_LIMIT"
      :unstyled="unstyled"
      @update:open="setOpen(item.value, $event)"
    >
      <template v-if="$slots.title" #title><slot name="title" :item="item" :open="isOpen(item.value)" /></template>
      <slot name="item" :item="item" :open="isOpen(item.value)">{{ item.content }}</slot>
    </Collapsible>
  </div>
</template>
