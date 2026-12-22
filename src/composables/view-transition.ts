interface ViewTransition {
  finished: Promise<void>
  ready?: Promise<void>
  updateCallbackDone?: Promise<void>
}

type WithTransitions = Document & { startViewTransition?: (update: () => void | Promise<void>) => ViewTransition }

export type ViewTransitionKind = 'fade' | 'morph'

let latest: ViewTransition | undefined

export async function withViewTransition(change: () => void | Promise<void>, kind: ViewTransitionKind = 'fade'): Promise<void> {
  const doc = typeof document === 'undefined' ? undefined : document as WithTransitions
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!doc?.startViewTransition || reduced || doc.visibilityState === 'hidden') {
    await change()
    return
  }

  const root = doc.documentElement
  root.dataset.mTransition = kind
  const transition = doc.startViewTransition(change)
  latest = transition
  for (const step of [transition.ready, transition.updateCallbackDone]) {
    step?.catch(() => undefined)
  }
  try {
    await transition.finished
  }
  finally {
    if (latest === transition) {
      latest = undefined
      delete root.dataset.mTransition
    }
  }
}
