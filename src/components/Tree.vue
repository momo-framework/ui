<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowReactive } from 'vue'
import { useT } from '../state/kit.ts'
import { warnOnce } from '../state/warn-once.ts'
import { useDefaults } from '../state/defaults.ts'
import { inlineStep } from '../composables/direction.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import { useVirtual } from '../composables/virtual.ts'
import type { ControlSize } from '../scale.ts'
import * as ICON from '../icons/glyphs.ts'
import Button from './Button.vue'
import Icon from './Icon.vue'
import ScrollBars from './ScrollBars.vue'

export interface TreeNode {
  id: string
  label: string
  children?: TreeNode[]
  lazy?: boolean
  disabled?: boolean
}

interface Row {
  kind: 'node' | 'status'
  node: TreeNode
  level: number
  position: number
  siblings: number
  parent: string | null
}

interface Frame {
  nodes: TreeNode[]
  index: number
  level: number
  parent: string | null
}

const props = withDefaults(defineProps<{
  nodes: TreeNode[]
  label?: string
  size?: ControlSize
  virtual?: boolean
  load?: (node: TreeNode, signal: AbortSignal) => Promise<TreeNode[]>
  pt?: PassThrough<'root' | 'item' | 'toggle' | 'label' | 'status' | 'retry' | 'spacer'>
  unstyled?: boolean
}>(), { size: undefined, load: undefined })

const selected = defineModel<string | null>('selected', { default: null })
const expanded = defineModel<string[]>('expanded', { default: () => [] })

defineSlots<{
  item?: (props: { node: TreeNode, level: number, expanded: boolean, selected: boolean }) => unknown
}>()

const ui = useDefaults('Tree', props, { size: 'md' as ControlSize })
const part = usePart('tree', props)
const t = useT()
const loaded = shallowReactive(new Map<string, TreeNode[]>())
const loading = shallowReactive(new Map<string, AbortController>())
const failed = shallowReactive(new Set<string>())
const root = ref<HTMLElement>()
const focused = ref<string | null>(null)

const opened = computed(() => new Set(expanded.value))

const childrenOf = (node: TreeNode): TreeNode[] | undefined => node.children ?? loaded.get(node.id)
const isBranch = (node: TreeNode): boolean => Boolean(childrenOf(node)?.length) || (Boolean(node.lazy) && !loaded.has(node.id))

const rows = computed<Row[]>(() => {
  const out: Row[] = []
  const path = new Set<string>()
  const stack: Frame[] = [{ nodes: props.nodes, index: 0, level: 1, parent: null }]
  while (stack.length) {
    const frame = stack.at(-1) as Frame
    const node = frame.nodes[frame.index]
    if (!node) {
      stack.pop()
      path.delete(frame.parent as string)
      continue
    }
    frame.index++
    out.push({ kind: 'node', node, level: frame.level, position: frame.index, siblings: frame.nodes.length, parent: frame.parent })
    if (!opened.value.has(node.id)) {
      continue
    }
    if (path.has(node.id)) {
      warnOnce(`tree-loop-${node.id}`, `[Momo] Tree: node "${node.id}" is its own ancestor, its children are skipped.`)
      continue
    }
    const children = childrenOf(node)
    if (children?.length) {
      path.add(node.id)
      stack.push({ nodes: children, index: 0, level: frame.level + 1, parent: node.id })
    }
    else if (node.lazy && (loading.has(node.id) || failed.has(node.id))) {
      out.push({ kind: 'status', node, level: frame.level + 1, position: 1, siblings: 1, parent: node.id })
    }
  }
  return out
})

const nodeRows = computed(() => rows.value.filter(row => row.kind === 'node'))
const places = computed(() => new Map(nodeRows.value.map((row, at) => [row.node.id, at])))

const virtualizer = useVirtual({
  enabled: () => Boolean(props.virtual),
  count: () => rows.value.length,
  scroller: () => root.value,
  list: () => root.value,
  keys: () => rows.value.map(row => `${row.kind}:${row.node.id}`),
  estimate: 32,
})
const drawn = computed(() => rows.value.slice(virtualizer.range.value.start, virtualizer.range.value.end))

const current = computed(() => focused.value ?? selected.value ?? nodeRows.value.find(row => !row.node.disabled)?.node.id ?? null)

const stop = computed(() => {
  if (current.value === null || drawn.value.some(row => row.kind === 'node' && row.node.id === current.value)) {
    return current.value
  }
  return drawn.value.find(row => row.kind === 'node' && !row.node.disabled)?.node.id
})

function isOpen(node: TreeNode): boolean {
  return opened.value.has(node.id)
}

async function fetchChildren(node: TreeNode): Promise<void> {
  const load = props.load
  if (!load || loaded.has(node.id) || loading.has(node.id)) {
    return
  }
  const own = new AbortController()
  loading.set(node.id, own)
  failed.delete(node.id)
  let settle: () => void
  try {
    const children = await load(node, own.signal)
    settle = () => loaded.set(node.id, children)
  }
  catch {
    settle = () => failed.add(node.id)
  }
  if (loading.get(node.id) === own) {
    loading.delete(node.id)
    settle()
  }
}

function cancel(id: string): void {
  loading.get(id)?.abort()
  loading.delete(id)
  failed.delete(id)
}

function toggle(node: TreeNode, open = !isOpen(node)): void {
  if (!isBranch(node)) {
    return
  }
  expanded.value = open ? [...new Set([...expanded.value, node.id])] : expanded.value.filter(id => id !== node.id)
  if (!open) {
    cancel(node.id)
  }
  else if (node.lazy) {
    void fetchChildren(node)
  }
}

function retry(node: TreeNode): void {
  failed.delete(node.id)
  void fetchChildren(node)
}

onBeforeUnmount(() => [...loading.keys()].forEach(cancel))

function choose(node: TreeNode): void {
  if (node.disabled) {
    return
  }
  selected.value = node.id
  focused.value = node.id
}

function press(node: TreeNode): void {
  choose(node)
  focused.value = node.id
  toggle(node)
}

async function move(id: string | null | undefined): Promise<void> {
  if (!id) {
    return
  }
  focused.value = id
  virtualizer.scrollTo(rows.value.indexOf(nodeRows.value[places.value.get(id) as number] as Row))
  await nextTick()
  root.value?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(id)}"]`)?.focus()
}

function expandSiblings(row: Row): void {
  const siblings = nodeRows.value.filter(item => item.parent === row.parent && isBranch(item.node)).map(item => item.node)
  expanded.value = [...new Set([...expanded.value, ...siblings.map(node => node.id)])]
  siblings.filter(node => node.lazy).forEach(node => void fetchChildren(node))
}

function typeahead(at: number, key: string): void {
  const list = nodeRows.value
  const needle = key.toLocaleLowerCase()
  for (let step = 1; step <= list.length; step++) {
    const item = list[(at + step) % list.length] as Row
    if (item.node.label.toLocaleLowerCase().startsWith(needle)) {
      void move(item.node.id)
      return
    }
  }
}

function keydown(event: KeyboardEvent, row: Row): void {
  const list = nodeRows.value
  const at = places.value.get(row.node.id) as number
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
    if (failed.has(row.node.id)) {
      retry(row.node)
    }
    else if (isBranch(row.node) && !open) {
      toggle(row.node, true)
    }
    else if (open && childrenOf(row.node)?.length) {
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
    <template v-for="row in drawn" :key="`${row.kind}:${row.node.id}`">
      <li
        v-if="row.kind === 'status'"
        v-bind="part('status', { failed: failed.has(row.node.id) })"
        role="none"
        :style="{ '--_level': row.level - 1 }"
      >
        <template v-if="failed.has(row.node.id)">
          {{ t('load_failed') }}
          <Button v-bind="part('retry')" size="sm" variant="ghost" :unstyled="unstyled" @click="retry(row.node)">{{ t('retry') }}</Button>
        </template>
        <template v-else>{{ t('loading') }}</template>
      </li>
      <li
        v-else
        v-bind="part('item', { selected: selected === row.node.id, disabled: row.node.disabled, branch: isBranch(row.node) })"
        role="treeitem"
        :data-node-id="row.node.id"
        :style="{ '--_level': row.level - 1 }"
        :aria-level="row.level"
        :aria-posinset="row.position"
        :aria-setsize="row.siblings"
        :aria-expanded="isBranch(row.node) ? isOpen(row.node) : undefined"
        :aria-busy="loading.has(row.node.id) ? 'true' : undefined"
        :aria-selected="selected === row.node.id"
        :aria-disabled="row.node.disabled ? 'true' : undefined"
        :tabindex="stop === row.node.id ? 0 : -1"
        @click="press(row.node)"
        @keydown="keydown($event, row)"
        @focus="focused = row.node.id"
      >
        <span v-bind="part('toggle', { open: isOpen(row.node) })" aria-hidden="true" @click.stop="toggle(row.node)">
          <Icon v-if="isBranch(row.node)" :name="ICON.chevronRight" />
        </span>
        <span v-bind="part('label')">
          <slot name="item" :node="row.node" :level="row.level" :expanded="isOpen(row.node)" :selected="selected === row.node.id">{{ row.node.label }}</slot>
        </span>
      </li>
    </template>
    <li v-if="virtualizer.after.value > 0" v-bind="part('spacer')" role="none" :style="{ height: `${virtualizer.after.value}px` }" />
    <ScrollBars v-if="virtual && !part.unstyled.value" as="li" />
  </ul>
</template>
