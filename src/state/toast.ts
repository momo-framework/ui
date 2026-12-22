import { computed, reactive, ref } from 'vue'
import type { MomoUIConfig } from '../config.ts'
import { perApp, whenGone } from './kit.ts'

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
  pending?: boolean
}

export type ToastInput = Omit<Toast, 'id' | 'tone' | 'duration' | 'count' | 'pending'> & Partial<Pick<Toast, 'tone' | 'duration'>>

export type PauseReason = 'pointer' | 'focus'

type HoldReason = PauseReason | 'queue'

const TOAST_DURATION = 2000
const TOAST_LIMIT = 3

interface Countdown {
  handle: ReturnType<typeof setTimeout> | undefined
  left: number
  endsAt: number
  holds: Set<HoldReason>
}

type Rest = Omit<ToastInput, 'title'>

export interface PromiseWords<T> {
  loading: string
  success: string | ((value: T) => string)
  error: string | ((reason: unknown) => string)
}

const waits = (toast: Toast) => toast.duration === 0 || toast.action !== undefined

const sameAs = (input: ToastInput & { tone: Tone }) => (toast: Toast) =>
  toast.tone === input.tone && toast.title === input.title && toast.description === input.description && !toast.action && !input.action && !toast.pending

const said = <T>(words: string | ((value: T) => string), value: T) => (typeof words === 'function' ? words(value) : words)

function createToasts(config: MomoUIConfig) {
  const toasts = reactive<Toast[]>([])
  const timers = new Map<number, Countdown>()
  const limit = ref(TOAST_LIMIT)
  const shown = computed(() => toasts.slice(-limit.value))
  let next = 1

  function run(id: number, countdown: Countdown) {
    countdown.endsAt = Date.now() + countdown.left
    if (Number.isFinite(countdown.left) && typeof window !== 'undefined') {
      countdown.handle = setTimeout(() => dismiss(id), countdown.left)
    }
  }

  function forget(id: number) {
    clearTimeout(timers.get(id)?.handle)
    timers.delete(id)
  }

  function hold(id: number, reason: HoldReason) {
    const countdown = timers.get(id)
    if (!countdown || countdown.holds.has(reason)) {
      return
    }
    countdown.holds.add(reason)
    if (countdown.handle !== undefined) {
      clearTimeout(countdown.handle)
      countdown.handle = undefined
      countdown.left = Math.max(0, countdown.endsAt - Date.now())
    }
  }

  function release(id: number, reason: HoldReason) {
    const countdown = timers.get(id)
    if (countdown?.holds.delete(reason) && countdown.holds.size === 0) {
      run(id, countdown)
    }
  }

  function settle() {
    const hidden = toasts.slice(0, -limit.value)
    const gone = new Set(hidden.filter(toast => !waits(toast)).map(toast => toast.id))
    hidden.forEach(toast => (gone.has(toast.id) ? forget(toast.id) : hold(toast.id, 'queue')))
    if (gone.size > 0) {
      toasts.splice(0, toasts.length, ...toasts.filter(toast => !gone.has(toast.id)))
    }
    shown.value.forEach(toast => release(toast.id, 'queue'))
  }

  function dismiss(id: number) {
    forget(id)
    const index = toasts.findIndex(toast => toast.id === id)
    if (index >= 0) {
      toasts.splice(index, 1)
      settle()
    }
  }

  function clear() {
    toasts.forEach(toast => forget(toast.id))
    toasts.splice(0)
  }

  function time(toast: Toast) {
    const holds = timers.get(toast.id)?.holds ?? new Set<HoldReason>()
    forget(toast.id)
    const countdown: Countdown = { handle: undefined, left: toast.duration > 0 ? toast.duration : Number.POSITIVE_INFINITY, endsAt: 0, holds }
    timers.set(toast.id, countdown)
    if (holds.size === 0) {
      run(toast.id, countdown)
    }
  }

  const completed = (input: ToastInput) => {
    const tone = input.tone ?? 'neutral'
    return { ...input, tone, duration: input.duration ?? (tone === 'negative' ? 0 : TOAST_DURATION) }
  }

  function push(input: ReturnType<typeof completed>, pending?: boolean): number {
    const toast: Toast = { ...input, id: next++, count: 1, pending }
    toasts.push(toast)
    time(toast)
    settle()
    return toast.id
  }

  function add(input: ToastInput): number {
    const whole = completed(input)
    const twin = toasts.find(sameAs(whole))
    if (!twin) {
      return push(whole)
    }
    twin.count++
    twin.duration = whole.duration
    time(twin)
    settle()
    return twin.id
  }

  function finish(id: number, input: ToastInput): boolean {
    const toast = toasts.find(one => one.id === id)
    if (toast) {
      Object.assign(toast, completed(input), { pending: undefined })
      time(toast)
      settle()
    }
    return toast !== undefined
  }

  async function follow<T>(task: Promise<T> | (() => Promise<T>), words: PromiseWords<T>): Promise<T> {
    const id = push({ title: words.loading, tone: 'neutral', duration: 0 }, true)
    try {
      const value = await (typeof task === 'function' ? task() : task)
      finish(id, { title: said(words.success, value), tone: 'positive' })
      return value
    }
    catch (error) {
      const input: ToastInput = { title: said(words.error, error), tone: 'negative' }
      if (!finish(id, input)) {
        add(input)
      }
      throw error
    }
  }

  function showAtMost(count: number) {
    limit.value = Math.max(1, Math.floor(count))
    settle()
  }

  whenGone(config, clear)

  return {
    toasts,
    shown,
    add,
    dismiss,
    hold: (id: number, reason: PauseReason = 'pointer') => hold(id, reason),
    release: (id: number, reason: PauseReason = 'pointer') => release(id, reason),
    showAtMost,
    clear,
    promise: follow,
    success: (title: string, rest: Rest = {}) => add({ ...rest, title, tone: 'positive' }),
    error: (title: string, rest: Rest = {}) => add({ ...rest, title, tone: 'negative' }),
    info: (title: string, rest: Rest = {}) => add({ ...rest, title, tone: 'info' }),
    warning: (title: string, rest: Rest = {}) => add({ ...rest, title, tone: 'warning' }),
  }
}

const toastsOf = perApp(createToasts)

export const useToast = () => toastsOf()
