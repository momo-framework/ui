import { shallowRef } from 'vue'

export interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'primary' | 'negative'
}

interface Pending extends ConfirmOptions {
  resolve: (value: boolean) => void
}

const pending = shallowRef<Pending | null>(null)
let hosts = 0

export function useConfirm() {
  return (options: ConfirmOptions): Promise<boolean> => {
    if (hosts === 0) {
      return Promise.reject(new Error('Momo UI: useConfirm() needs one <MConfirmDialog /> mounted in the app.'))
    }
    pending.value?.resolve(false)
    return new Promise((resolve) => {
      pending.value = { ...options, resolve }
    })
  }
}

export function useConfirmHost(): () => void {
  hosts++
  return () => {
    hosts--
    if (hosts === 0) {
      useConfirmState().answer(false)
    }
  }
}

export function useConfirmState() {
  const answer = (value: boolean) => {
    const current = pending.value
    pending.value = null
    current?.resolve(value)
  }
  return { pending, answer }
}
