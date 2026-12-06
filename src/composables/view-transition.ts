interface ViewTransition {
  finished: Promise<void>
}

type WithTransitions = Document & { startViewTransition?: (update: () => void | Promise<void>) => ViewTransition }

export type ViewTransitionKind = 'fade' | 'morph'

export function withViewTransition(change: () => void | Promise<void>, kind: ViewTransitionKind = 'fade'): void {
  const doc = typeof document === 'undefined' ? undefined : document as WithTransitions
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!doc?.startViewTransition || reduced || doc.visibilityState === 'hidden') {
    void change()
    return
  }

  const root = doc.documentElement
  root.dataset.mTransition = kind
  const transition = doc.startViewTransition(change)
  void transition.finished.finally(() => delete root.dataset.mTransition).catch(() => undefined)
}
