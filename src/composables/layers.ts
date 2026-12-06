import { ref, watch } from 'vue'
import type { Ref } from 'vue'
import { onDispose } from './dispose.ts'

type Elements = () => (HTMLElement | null | undefined)[]

const open: { id: symbol, elements: Elements }[] = []

export function openLayer(id: symbol, elements: Elements) {
  open.push({ id, elements })
}

export function closeLayer(id: symbol) {
  const index = open.findIndex(layer => layer.id === id)
  if (index >= 0) {
    open.splice(index, 1)
  }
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
