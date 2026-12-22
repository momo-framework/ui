import { nextTick, watch } from 'vue'
import type { Ref } from 'vue'
import { onDispose } from './dispose.ts'
import { closeLayer, holdsLayerAfter, openLayer } from './layers.ts'

const holds = new Map<Element, number>()

function hold(el: Element) {
  const count = holds.get(el)
  if (count === undefined && el.hasAttribute('inert')) {
    return false
  }
  holds.set(el, (count ?? 0) + 1)
  el.setAttribute('inert', '')
  return true
}

function free(el: Element) {
  const count = (holds.get(el) as number) - 1
  if (count > 0) {
    holds.set(el, count)
    return
  }
  holds.delete(el)
  el.removeAttribute('inert')
}

const SKIPPED = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'LINK'])

const reachable = new WeakSet<Element>()

export function keepReachable(el: Element): () => void {
  reachable.add(el)
  return () => reachable.delete(el)
}

export function useInertOutside(active: Ref<boolean>, root: () => HTMLElement | null | undefined) {
  const id = Symbol('inert')
  let held = new Set<Element>()
  let watcher: MutationObserver | null = null

  const covered = (el: Element, own: HTMLElement) => !SKIPPED.has(el.tagName) && !el.contains(own) && !reachable.has(el) && !holdsLayerAfter(id, el)

  const take = (el: Element, own: HTMLElement) => {
    if (!held.has(el) && covered(el, own) && hold(el)) {
      held.add(el)
    }
  }

  const release = () => {
    watcher?.disconnect()
    watcher = null
    closeLayer(id)
    held.forEach(free)
    held = new Set()
  }

  watch(active, async (value) => {
    if (typeof document === 'undefined') {
      return
    }
    release()
    if (!value) {
      return
    }
    await nextTick()
    const own = root()
    if (!own || !active.value) {
      return
    }
    openLayer(id, () => [root()], 'inert')
    const body = own.ownerDocument.body
    ;[...body.children].forEach(el => take(el, own))
    watcher = new MutationObserver((changes) => {
      changes.forEach((change) => {
        change.addedNodes.forEach(node => node instanceof Element && node.parentElement === body && take(node, own))
        change.removedNodes.forEach((node) => {
          if (node instanceof Element && held.delete(node)) {
            free(node)
          }
        })
      })
    })
    watcher.observe(body, { childList: true })
  }, { immediate: true })

  onDispose(release)
}
