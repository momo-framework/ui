import { reactive } from 'vue'

export type Tone = 'primary' | 'neutral' | 'positive' | 'negative' | 'warning' | 'info'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface Toast {
  id: number
  title: string
  description?: string
  tone: Tone
  duration: number
  action?: ToastAction
}

export type ToastInput = Omit<Toast, 'id' | 'tone' | 'duration'> & Partial<Pick<Toast, 'tone' | 'duration'>>

const TOAST_DURATION = 2000

interface Countdown {
  handle: ReturnType<typeof setTimeout> | undefined
  endsAt: number
  left: number
}

const toasts = reactive<Toast[]>([])
const timers = new Map<number, Countdown>()
let next = 1

export function useToast() {
  const start = (id: number, ms: number) => {
    timers.set(id, { handle: setTimeout(() => dismiss(id), ms), endsAt: Date.now() + ms, left: ms })
  }

  const dismiss = (id: number) => {
    clearTimeout(timers.get(id)?.handle)
    timers.delete(id)
    const index = toasts.findIndex(t => t.id === id)
    if (index >= 0) {
      toasts.splice(index, 1)
    }
  }

  const add = (input: ToastInput): number => {
    const tone = input.tone ?? 'neutral'
    const toast: Toast = { duration: tone === 'negative' ? 0 : TOAST_DURATION, ...input, tone, id: next++ }
    toasts.push(toast)
    if (toast.duration > 0) {
      start(toast.id, toast.duration)
    }
    return toast.id
  }

  const hold = (id: number) => {
    const countdown = timers.get(id)
    if (countdown?.handle !== undefined) {
      clearTimeout(countdown.handle)
      countdown.handle = undefined
      countdown.left = Math.max(0, countdown.endsAt - Date.now())
    }
  }

  const release = (id: number) => {
    const countdown = timers.get(id)
    if (countdown && countdown.handle === undefined) {
      start(id, countdown.left)
    }
  }

  return {
    toasts,
    add,
    dismiss,
    hold,
    release,
    clear: () => [...toasts].forEach(t => dismiss(t.id)),
    success: (title: string, rest: Omit<ToastInput, 'title'> = {}) => add({ ...rest, title, tone: 'positive' }),
    error: (title: string, rest: Omit<ToastInput, 'title'> = {}) => add({ ...rest, title, tone: 'negative' }),
    info: (title: string, rest: Omit<ToastInput, 'title'> = {}) => add({ ...rest, title, tone: 'info' }),
    warning: (title: string, rest: Omit<ToastInput, 'title'> = {}) => add({ ...rest, title, tone: 'warning' }),
  }
}
