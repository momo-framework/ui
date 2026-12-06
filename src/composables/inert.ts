import { nextTick, watch } from 'vue'
import type { Ref } from 'vue'
import { onDispose } from './dispose.ts'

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

const FREE = new Set(['toast', 'tooltip', 'hover-card'])

const covered = (el: Element) => !SKIPPED.has(el.tagName) && !FREE.has(el.getAttribute('data-scope') as string)

export function useInertOutside(active: Ref<boolean>, root: () => HTMLElement | null | undefined) {
  let held: Element[] = []

  const release = () => {
    held.forEach(free)
    held = []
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
    held = [...document.body.children].filter(el => !el.contains(own) && covered(el) && hold(el))
  }, { immediate: true })

  onDispose(release)
}
