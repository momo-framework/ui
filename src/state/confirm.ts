import { nextTick, shallowRef } from 'vue'
import { perApp, whenGone } from './kit.ts'

export interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'primary' | 'negative'
}

export interface ConfirmPolicy {
  busy?: 'replace' | 'queue'
}

interface Pending extends ConfirmOptions {
  resolve: (value: boolean) => void
}

const storeOf = perApp((config) => {
  const pending = shallowRef<Pending | null>(null)
  const queue: Pending[] = []
  const store = { pending, queue, hosts: 0, answer, drop }

  function answer(value: boolean): void {
    const current = pending.value
    pending.value = null
    current?.resolve(value)
    void nextTick(() => {
      pending.value ??= queue.shift() ?? null
    })
  }

  function drop(): void {
    queue.splice(0).forEach(({ resolve }) => resolve(false))
    answer(false)
  }

  whenGone(config, drop)
  return store
})

export function useConfirm({ busy = 'replace' }: ConfirmPolicy = {}) {
  const store = storeOf()
  return (options: ConfirmOptions): Promise<boolean> => {
    if (store.hosts === 0) {
      return Promise.reject(new Error('Momo UI: useConfirm() needs one <MConfirmDialog /> mounted in the app.'))
    }
    return new Promise((resolve) => {
      const asked = { ...options, resolve }
      if (busy === 'queue' && (store.pending.value || store.queue.length > 0)) {
        store.queue.push(asked)
        return
      }
      store.pending.value?.resolve(false)
      store.pending.value = asked
    })
  }
}

export function useConfirmHost() {
  const store = storeOf()
  return {
    pending: store.pending,
    answer: store.answer,
    enter: () => {
      store.hosts++
      return () => {
        store.hosts--
        if (store.hosts === 0) {
          store.drop()
        }
      }
    },
  }
}
