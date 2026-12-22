<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useDefaults } from '../composables/defaults.ts'
import { inlineStep } from '../composables/direction.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import { useVirtual } from '../composables/virtual.ts'
import type { ControlSize } from '../scale.ts'
import { ICON } from '../icons/lucide.ts'
import Icon from './Icon.vue'
import ScrollBars from './ScrollBars.vue'

export interface TreeNode {
  id: string
  label: string
  children?: TreeNode[]
  disabled?: boolean
}

interface Row {
  node: TreeNode
  level: number
  position: number
  siblings: number
  parent: string | null
}

const props = withDefaults(defineProps<{
  nodes: TreeNode[]
  label?: string
  size?: ControlSize
  virtual?: boolean
  pt?: PassThrough<'root' | 'item' | 'toggle' | 'label' | 'spacer'>
  unstyled?: boolean
}>(), { size: undefined })

const selected = defineModel<string | null>('selected', { default: null })
const expanded = defineModel<string[]>('expanded', { default: () => [] })

defineSlots<{
  item?: (props: { node: TreeNode, level: number, expanded: boolean, selected: boolean }) => unknown
}>()

const ui = useDefaults('Tree', props, { size: 'md' as ControlSize })
const part = usePart('tree', props)
const root = ref<HTMLElement>()
const focused = ref<string | null>(null)

const opened = computed(() => new Set(expanded.value))

const rows = computed<Row[]>(() => {
  const out: Row[] = []
  const walk = (nodes: TreeNode[], level: number, parent: string | null) => {
    nodes.forEach((node, index) => {
      out.push({ node, level, position: index + 1, siblings: nodes.length, parent })
      if (node.children?.length && opened.value.has(node.id)) {
        walk(node.children, level + 1, node.id)
      }
    })
  }
  walk(props.nodes, 1, null)
  return out
})

const virtualizer = useVirtual({
  enabled: () => Boolean(props.virtual),
  count: () => rows.value.length,
  scroller: () => root.value,
  list: () => root.value,
  estimate: 32,
})
const drawn = computed(() => rows.value.slice(virtualizer.range.value.start, virtualizer.range.value.end))

const current = computed(() => focused.value ?? selected.value ?? rows.value.find(row => !row.node.disabled)?.node.id ?? null)

const stop = computed(() => {
  if (current.value === null || drawn.value.some(row => row.node.id === current.value)) {
    return current.value
  }
  return drawn.value.find(row => !row.node.disabled)?.node.id
})

function isOpen(node: TreeNode): boolean {
  return opened.value.has(node.id)
}

function toggle(node: TreeNode, open = !isOpen(node)): void {
  if (!node.children?.length) {
    return
  }
  expanded.value = open ? [...new Set([...expanded.value, node.id])] : expanded.value.filter(id => id !== node.id)
}

function choose(node: TreeNode): void {
  if (node.disabled) {
    return
  }
  selected.value = node.id
  focused.value = node.id
}

function press(node: TreeNode): void {
  choose(node)
  if (!node.disabled) {
    toggle(node)
  }
}

async function move(id: string | null | undefined): Promise<void> {
  if (!id) {
    return
  }
  focused.value = id
  virtualizer.scrollTo(rows.value.findIndex(row => row.node.id === id))
  await nextTick()
  root.value?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(id)}"]`)?.focus()
}

function expandSiblings(row: Row): void {
  const siblings = rows.value.filter(item => item.parent === row.parent && item.node.children?.length).map(item => item.node.id)
  expanded.value = [...new Set([...expanded.value, ...siblings])]
}

function typeahead(at: number, key: string): void {
  const list = rows.value
  const order = list.map((_, i) => list[(at + 1 + i) % list.length] as Row)
  const match = order.find(item => item.node.label.toLocaleLowerCase().startsWith(key.toLocaleLowerCase()))
  void move(match?.node.id)
}

function keydown(event: KeyboardEvent, row: Row): void {
  const list = rows.value
  const at = list.findIndex(item => item.node.id === row.node.id)
  const step = inlineStep(event, root.value)
  const open = isOpen(row.node)
  const actions: Record<string, () => void> = {
    'ArrowDown': () => void move(list[at + 1]?.node.id),
    'ArrowUp': () => void move(list[at - 1]?.node.id),
    'Home': () => void move(list[0]?.node.id),
    'End': () => void move(list.at(-1)?.node.id),
    'Enter': () => choose(row.node),
    ' ': () => choose(row.node),
    '*': () => expandSiblings(row),
  }
  const printable = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
  if (step === 1) {
    if (row.node.children?.length && !open) {
      toggle(row.node, true)
    }
    else if (open) {
      void move(list[at + 1]?.node.id)
    }
  }
  else if (step === -1) {
    if (open) {
      toggle(row.node, false)
    }
    else {
      void move(row.parent)
    }
  }
  else if (actions[event.key]) {
    actions[event.key]?.()
  }
  else if (printable) {
    typeahead(at, event.key)
  }
  else {
    return
  }
  event.preventDefault()
}
</script>

<template>
  <ul ref="root" v-bind="part('root', { size: ui.size, virtual })" role="tree" :aria-label="label">
    <li v-if="virtualizer.before.value > 0" v-bind="part('spacer')" role="none" :style="{ height: `${virtualizer.before.value}px` }" />
    <li
      v-for="row in drawn"
      :key="row.node.id"
      v-bind="part('item', { selected: selected === row.node.id, disabled: row.node.disabled, branch: !!row.node.children?.length })"
      role="treeitem"
      :data-node-id="row.node.id"
      :style="{ '--_level': row.level - 1 }"
      :aria-level="row.level"
      :aria-posinset="row.position"
      :aria-setsize="row.siblings"
      :aria-expanded="row.node.children?.length ? isOpen(row.node) : undefined"
      :aria-selected="selected === row.node.id"
      :aria-disabled="row.node.disabled ? 'true' : undefined"
      :tabindex="stop === row.node.id ? 0 : -1"
      @click="press(row.node)"
      @keydown="keydown($event, row)"
      @focus="focused = row.node.id"
    >
      <span v-bind="part('toggle', { open: isOpen(row.node) })" aria-hidden="true" @click.stop="toggle(row.node)">
        <Icon v-if="row.node.children?.length" :name="ICON.chevronRight" />
      </span>
      <span v-bind="part('label')">
        <slot name="item" :node="row.node" :level="row.level" :expanded="isOpen(row.node)" :selected="selected === row.node.id">{{ row.node.label }}</slot>
      </span>
    </li>
    <li v-if="virtualizer.after.value > 0" v-bind="part('spacer')" role="none" :style="{ height: `${virtualizer.after.value}px` }" />
    <ScrollBars v-if="virtual && !part.unstyled.value" as="li" />
  </ul>
</template>
