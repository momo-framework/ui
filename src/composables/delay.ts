import type { Ref } from 'vue'
import { onDispose } from './dispose.ts'

export function useDelayedOpen(open: Ref<boolean>, blocked: () => boolean | undefined) {
  let timer: ReturnType<typeof setTimeout> | undefined

  const cancel = () => clearTimeout(timer)

  const later = (value: boolean, ms: number) => {
    cancel()
    if (!(value && blocked())) {
      timer = setTimeout(() => (open.value = value), ms)
    }
  }

  const close = () => {
    cancel()
    open.value = false
  }

  onDispose(cancel)

  return { later, close, cancel }
}
