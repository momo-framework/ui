import { computed, reactive, ref } from 'vue'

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
  count: number
}

export type ToastInput = Omit<Toast, 'id' | 'tone' | 'duration' | 'count'> & Partial<Pick<Toast, 'tone' | 'duration'>>

type HoldReason = 'person' | 'queue'

const TOAST_DURATION = 2000
const TOAST_LIMIT = 3

interface Countdown {
  handle: ReturnType<typeof setTimeout> | undefined
  left: number
  endsAt: number
  holds: Set<HoldReason>
}

const toasts = reactive<Toast[]>([])
const timers = new Map<number, Countdown>()
const limit = ref(TOAST_LIMIT)
const shown = computed(() => toasts.slice(-limit.value))
let next = 1

const waits = (toast: Toast) => toast.duration === 0 || toast.action !== undefined

const sameAs = (input: ToastInput & { tone: Tone }) => (toast: Toast) =>
  toast.tone === input.tone && toast.title === input.title && toast.description === input.description && !toast.action && !input.action

function run(id: number, countdown: Countdown) {
  countdown.endsAt = Date.now() + countdown.left
  if (Number.isFinite(countdown.left)) {
    countdown.handle = setTimeout(() => dismiss(id), countdown.left)
  }
}

function stop(countdown: Countdown) {
  clearTimeout(countdown.handle)
  countdown.handle = undefined
  countdown.left = Math.max(0, countdown.endsAt - Date.now())
}

function hold(id: number, reason: HoldReason) {
  const countdown = timers.get(id)
  if (!countdown || countdown.holds.has(reason)) {
    return
  }
  countdown.holds.add(reason)
  if (countdown.handle !== undefined) {
    stop(countdown)
  }
}

function release(id: number, reason: HoldReason) {
  const countdown = timers.get(id)
  if (countdown?.holds.delete(reason) && countdown.holds.size === 0) {
    run(id, countdown)
  }
}

function settle() {
  const visible = new Set(shown.value)
  for (const toast of [...toasts]) {
    if (visible.has(toast)) {
      release(toast.id, 'queue')
    }
    else if (waits(toast)) {
      hold(toast.id, 'queue')
    }
    else {
      dismiss(toast.id)
    }
  }
}

function dismiss(id: number) {
  clearTimeout(timers.get(id)?.handle)
  timers.delete(id)
  const index = toasts.findIndex(t => t.id === id)
  if (index >= 0) {
    toasts.splice(index, 1)
    settle()
  }
}

function time(toast: Toast, holds = new Set<HoldReason>()) {
  const countdown: Countdown = { handle: undefined, left: toast.duration > 0 ? toast.duration : Number.POSITIVE_INFINITY, endsAt: 0, holds }
  timers.set(toast.id, countdown)
  if (holds.size === 0) {
    run(toast.id, countdown)
  }
}

function add(input: ToastInput): number {
  const tone = input.tone ?? 'neutral'
  const duration = input.duration ?? (tone === 'negative' ? 0 : TOAST_DURATION)
  const twin = toasts.find(sameAs({ ...input, tone }))
  if (twin) {
    twin.count++
    twin.duration = duration
    const before = timers.get(twin.id)
    clearTimeout(before?.handle)
    time(twin, before?.holds)
    settle()
    return twin.id
  }
  const toast: Toast = { ...input, tone, duration, id: next++, count: 1 }
  toasts.push(toast)
  time(toast)
  settle()
  return toast.id
}

function showAtMost(count: number) {
  limit.value = Math.max(1, Math.floor(count))
  settle()
}

export function useToast() {
  return {
    toasts,
    shown,
    add,
    dismiss,
    hold: (id: number) => hold(id, 'person'),
    release: (id: number) => release(id, 'person'),
    showAtMost,
    clear: () => [...toasts].forEach(t => dismiss(t.id)),
    success: (title: string, rest: Omit<ToastInput, 'title'> = {}) => add({ ...rest, title, tone: 'positive' }),
    error: (title: string, rest: Omit<ToastInput, 'title'> = {}) => add({ ...rest, title, tone: 'negative' }),
    info: (title: string, rest: Omit<ToastInput, 'title'> = {}) => add({ ...rest, title, tone: 'info' }),
    warning: (title: string, rest: Omit<ToastInput, 'title'> = {}) => add({ ...rest, title, tone: 'warning' }),
  }
}
