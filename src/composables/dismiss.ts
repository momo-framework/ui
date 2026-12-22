import { onDispose } from './dispose.ts'
import { nextTick, watch } from 'vue'
import type { Ref } from 'vue'
import { closeLayer, documentOf, onTop, openLayer } from './layers.ts'

export function useDismiss(open: Ref<boolean>, inside: () => (HTMLElement | null | undefined)[], close: (reason: 'escape' | 'outside', event: Event) => void, options: { outside?: boolean } = {}) {
  const id = Symbol('layer')

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.isComposing && onTop(id, 'dismiss')) {
      event.stopPropagation()
      close('escape', event)
    }
  }

  const onPointer = (event: PointerEvent) => {
    if (!onTop(id, 'dismiss') || options.outside === false) {
      return
    }
    const path = event.composedPath()
    if (path.length > 0 && !inside().some(el => el && path.includes(el))) {
      close('outside', event)
    }
  }

  const docs = new Set<Document>()

  const listenIn = (doc: Document) => {
    if (!docs.has(doc)) {
      docs.add(doc)
      doc.addEventListener('keydown', onKey, true)
      doc.addEventListener('pointerdown', onPointer, true)
    }
  }

  const stop = () => {
    closeLayer(id)
    docs.forEach((doc) => {
      doc.removeEventListener('keydown', onKey, true)
      doc.removeEventListener('pointerdown', onPointer, true)
    })
    docs.clear()
  }

  watch(open, async (value) => {
    if (typeof document === 'undefined') {
      return
    }
    stop()
    if (!value) {
      return
    }
    openLayer(id, inside, 'dismiss')
    listenIn(document)
    await nextTick()
    if (open.value) {
      listenIn(documentOf(inside))
    }
  }, { immediate: true })

  onDispose(stop)
}
