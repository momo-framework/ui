import { ref, watch } from 'vue'
import type { Ref } from 'vue'
import { onDispose } from './dispose.ts'

type Elements = () => (HTMLElement | null | undefined)[]

export type LayerKind = 'dismiss' | 'trap' | 'inert'

interface Layer {
  id: symbol
  kind: LayerKind | undefined
  elements: Elements
}

const open: Layer[] = []

export function openLayer(id: symbol, elements: Elements, kind?: LayerKind) {
  open.push({ id, kind, elements })
}

export function documentOf(elements: Elements): Document {
  return elements().find(Boolean)?.ownerDocument ?? document
}

export function onTop(id: symbol, kind: LayerKind): boolean {
  const at = open.findIndex(layer => layer.id === id)
  if (at < 0) {
    return false
  }
  const own = documentOf((open[at] as Layer).elements)
  return !open.slice(at + 1).some(layer => layer.kind === kind && documentOf(layer.elements) === own)
}

export function closeLayer(id: symbol) {
  const index = open.findIndex(layer => layer.id === id)
  if (index >= 0) {
    open.splice(index, 1)
  }
}

export function holdsLayerAfter(id: symbol, node: Node): boolean {
  const from = open.findIndex(layer => layer.id === id)
  return open.slice(from + 1).some(layer => layer.elements().some(el => el && (el.contains(node) || node.contains(el))))
}

export function inLayersFrom(id: symbol, target: Node): boolean {
  const from = open.findIndex(layer => layer.id === id)
  return open.slice(from).some(layer => layer.elements().some(el => el?.contains(target)))
}

let modals = 0
let raised = 0

function leave() {
  modals--
  if (modals === 0) {
    raised = 0
  }
}

export function useModalOrder(visible: Ref<boolean>): Ref<number> {
  const order = ref(0)
  watch(visible, (now, before) => {
    if (now) {
      modals++
      order.value = ++raised
    }
    else if (before) {
      leave()
    }
  }, { immediate: true })
  onDispose(() => visible.value && leave())
  return order
}
