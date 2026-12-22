import { onDispose } from './dispose.ts'
import { nextTick, watch } from 'vue'
import type { Ref } from 'vue'
import { closeLayer, inLayersFrom, openLayer } from './layers.ts'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',')

const traps: symbol[] = []

function rendered(el: HTMLElement): boolean {
  return typeof el.checkVisibility !== 'function' || el.checkVisibility({ visibilityProperty: true })
}

function reachable(el: HTMLElement): boolean {
  const fieldset = el.closest('fieldset[disabled]')
  const freedByLegend = !!fieldset && !!el.closest('legend') && el.closest('legend') === fieldset.querySelector(':scope > legend')
  return el.getAttribute('tabindex') !== '-1'
    && (!fieldset || freedByLegend || !el.matches('button, input, select, textarea'))
    && !el.closest('[inert], [hidden]')
    && el.getAttribute('aria-hidden') !== 'true'
    && rendered(el)
}

export function canFocus(el: HTMLElement): boolean {
  return el.isConnected && el.matches(FOCUSABLE) && reachable(el)
}

export function focusable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(reachable)
}

export function useFocusTrap(container: Ref<HTMLElement | null | undefined>, active: Ref<boolean>, initial?: () => HTMLElement | null | undefined) {
  const id = Symbol('trap')
  let previous: HTMLElement | null = null
  let lastInside: HTMLElement | null = null

  const onKey = (event: KeyboardEvent) => {
    const root = container.value
    if (event.key !== 'Tab' || !root || traps.at(-1) !== id) {
      return
    }
    const items = focusable(root)
    const first = items[0]
    const last = items.at(-1)
    const current = document.activeElement
    if (!first || !last) {
      event.preventDefault()
      root.focus()
      return
    }
    if (!root.contains(current)) {
      event.preventDefault()
      ;(event.shiftKey ? last : first).focus()
    }
    else if (event.shiftKey && (current === first || current === root)) {
      event.preventDefault()
      last.focus()
    }
    else if (!event.shiftKey && current === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const onFocusIn = (event: FocusEvent) => {
    const root = container.value
    const target = event.target
    if (!root || traps.at(-1) !== id || !(target instanceof HTMLElement)) {
      return
    }
    if (root.contains(target)) {
      lastInside = target
      return
    }
    if (inLayersFrom(id, target)) {
      return
    }
    const back = lastInside && root.contains(lastInside) ? lastInside : focusable(root)[0] ?? root
    back.focus({ preventScroll: true })
  }

  const release = () => {
    const index = traps.indexOf(id)
    if (index < 0) {
      return
    }
    traps.splice(index, 1)
    closeLayer(id)
    document.removeEventListener('keydown', onKey)
    document.removeEventListener('focusin', onFocusIn)
    lastInside = null
    if (previous?.isConnected) {
      previous.focus({ preventScroll: true })
    }
    previous = null
  }

  watch(active, async (value) => {
    if (typeof document === 'undefined') {
      return
    }
    if (!value) {
      release()
      return
    }
    previous = document.activeElement as HTMLElement | null
    traps.push(id)
    openLayer(id, () => [container.value])
    document.addEventListener('keydown', onKey)
    document.addEventListener('focusin', onFocusIn)
    await nextTick()
    const root = container.value
    if (root) {
      const target = initial?.() ?? root.querySelector<HTMLElement>('[autofocus]') ?? focusable(root)[0] ?? root
      target.focus({ preventScroll: true })
    }
  }, { immediate: true })

  onDispose(release)
}

export function focusShown(event: FocusEvent): boolean {
  return (event.target as Element).matches(':focus-visible')
}
