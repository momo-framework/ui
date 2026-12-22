import { computed, nextTick, ref, watch } from 'vue'
import { onDispose } from './dispose.ts'

export interface VirtualOptions {
  enabled: () => boolean
  count: () => number
  scroller: () => HTMLElement | null | undefined
  list: () => HTMLElement | null | undefined
  estimate: number
  overscan?: number
}

export interface VirtualRange {
  start: number
  end: number
}

function shrinkOf(list: HTMLElement): number {
  const drawn = list.getBoundingClientRect().height
  return drawn > 0 && list.offsetHeight > 0 ? drawn / list.offsetHeight : 1
}

export function useVirtual(options: VirtualOptions) {
  const overscan = options.overscan ?? 6
  const size = ref(options.estimate)
  const offset = ref(0)
  const viewport = ref(0)
  let frame = 0
  let observer: ResizeObserver | null = null
  let listening: HTMLElement | null = null

  const range = computed<VirtualRange>((previous) => {
    const total = options.count()
    let next: VirtualRange = { start: 0, end: total }
    if (options.enabled()) {
      const first = Math.max(0, Math.floor(offset.value / size.value) - overscan)
      const shown = Math.ceil(viewport.value / size.value) + overscan * 2
      const start = Math.min(first, Math.max(0, total - shown))
      next = { start, end: Math.min(total, start + shown) }
    }
    return previous && previous.start === next.start && previous.end === next.end ? previous : next
  })

  const before = computed(() => (options.enabled() ? range.value.start * size.value : 0))
  const after = computed(() => (options.enabled() ? (options.count() - range.value.end) * size.value : 0))

  const topOf = (scroller: HTMLElement, list: HTMLElement) => (list === scroller
    ? 0
    : (list.getBoundingClientRect().top - scroller.getBoundingClientRect().top) / shrinkOf(list) + scroller.scrollTop)

  const measure = () => {
    const scroller = options.scroller()
    const list = options.list()
    if (!scroller || !list) {
      return
    }
    const rendered = range.value.end - range.value.start
    const own = list === scroller
    const drawn = (own ? list.scrollHeight : list.getBoundingClientRect().height / shrinkOf(list)) - before.value - after.value
    const stretched = own && list.scrollHeight <= list.clientHeight
    if (rendered > 0 && drawn > 0 && !stretched) {
      size.value = drawn / rendered
    }
    offset.value = Math.max(0, scroller.scrollTop - topOf(scroller, list))
    viewport.value = scroller.clientHeight
  }

  const schedule = () => {
    if (!options.enabled()) {
      return
    }
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measure)
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    listening?.removeEventListener('scroll', schedule)
    listening = null
    observer?.disconnect()
    observer = null
  }

  const start = () => {
    stop()
    const scroller = options.scroller()
    if (!options.enabled() || !scroller) {
      return
    }
    listening = scroller
    scroller.addEventListener('scroll', schedule, { passive: true })
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(schedule)
      observer.observe(scroller)
      const list = options.list()
      if (list && list !== scroller) {
        observer.observe(list)
      }
    }
    measure()
  }

  const scrollTo = (index: number) => {
    const scroller = options.scroller()
    const list = options.list()
    if (!scroller || !list || !options.enabled()) {
      return
    }
    const top = topOf(scroller, list)
    const at = top + index * size.value
    if (at < scroller.scrollTop) {
      scroller.scrollTop = at
    }
    else if (at + size.value > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTop = at + size.value - scroller.clientHeight
    }
    measure()
  }

  if (typeof document !== 'undefined') {
    let planned = 0
    watch([options.enabled, options.scroller, options.list], () => {
      const plan = ++planned
      void nextTick(() => plan === planned && start())
    }, { immediate: true, flush: 'post' })

    watch(options.count, schedule)
    onDispose(() => {
      planned++
      stop()
    })
  }

  return { range, before, after, scrollTo, measure }
}
