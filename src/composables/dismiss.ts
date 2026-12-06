import { onDispose } from './dispose.ts'
import { watch } from 'vue'
import type { Ref } from 'vue'
import { closeLayer, openLayer } from './layers.ts'

const stack: symbol[] = []

export function useDismiss(open: Ref<boolean>, inside: () => (HTMLElement | null | undefined)[], close: (reason: 'escape' | 'outside', event: Event) => void, options: { outside?: boolean } = {}) {
  const id = Symbol('layer')

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.isComposing && stack.at(-1) === id) {
      event.stopPropagation()
      close('escape', event)
    }
  }

  const onPointer = (event: PointerEvent) => {
    if (stack.at(-1) !== id || options.outside === false) {
      return
    }
    const path = event.composedPath()
    if (path.length > 0 && !inside().some(el => el && path.includes(el))) {
      close('outside', event)
    }
  }

  const stop = () => {
    const index = stack.indexOf(id)
    if (index >= 0) {
      stack.splice(index, 1)
    }
    closeLayer(id)
    document.removeEventListener('keydown', onKey, true)
    document.removeEventListener('pointerdown', onPointer, true)
  }

  watch(open, (value) => {
    if (typeof document === 'undefined') {
      return
    }
    if (value) {
      stack.push(id)
      openLayer(id, inside)
      document.addEventListener('keydown', onKey, true)
      document.addEventListener('pointerdown', onPointer, true)
    }
    else {
      stop()
    }
  }, { immediate: true })

  onDispose(stop)
}
