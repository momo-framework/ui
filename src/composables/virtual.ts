import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { onDispose } from './dispose.ts'

export interface VirtualOptions {
  enabled: () => boolean
  count: () => number
  scroller: () => HTMLElement | null | undefined
  list: () => HTMLElement | null | undefined
  estimate: number
  keys?: () => readonly unknown[]
  starts?: string
  overscan?: number
}

export interface VirtualRange {
  start: number
  end: number
}

const NOT_ROWS = '[data-part="spacer"], [data-scope="scroll-bars"]'
const NOTICEABLE = 0.5

function shrinkOf(list: HTMLElement): number {
  const drawn = list.getBoundingClientRect().height
  return drawn > 0 && list.offsetHeight > 0 ? drawn / list.offsetHeight : 1
}

function heightsIn(list: HTMLElement, starts: string): number[] {
  const items = [...list.querySelectorAll(starts)]
  const children = [...list.children].filter(child => !child.matches(NOT_ROWS))
  const shrink = shrinkOf(list)
  const edges = [...items.map(item => item.getBoundingClientRect().top), children.at(-1)?.getBoundingClientRect().bottom ?? 0]
  return items.map((_, at) => ((edges[at + 1] as number) - (edges[at] as number)) / shrink)
}

function indexAt(tops: Float64Array, place: number): number {
  let low = 0
  let high = tops.length - 1
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if ((tops[middle] as number) <= place) {
      low = middle
    }
    else {
      high = middle
    }
  }
  return low
}

export function useVirtual(options: VirtualOptions) {
  const overscan = options.overscan ?? 6
  const starts = options.starts ?? `:scope > :not(${NOT_ROWS})`
  const known = new Map<unknown, number>()
  const learned = shallowRef<{ base: Float64Array, heights: Float64Array }>()
  const offset = ref(0)
  const viewport = ref(0)
  let guess = options.estimate
  let aim: number | null = null
  let atEnd = false
  let owed = 0
  let frame = 0
  let observer: ResizeObserver | null = null
  let listening: HTMLElement | null = null

  const base = computed(() => {
    const keys = options.keys?.()
    return Float64Array.from({ length: options.count() }, (_, index) => known.get(keys ? keys[index] : index) ?? 0)
  })

  const heights = computed(() => (learned.value?.base === base.value ? learned.value.heights : base.value))

  const tops = computed(() => {
    const own = heights.value
    const places = new Float64Array(own.length + 1)
    own.forEach((height, index) => (places[index + 1] = (places[index] as number) + (height || guess)))
    return places
  })

  const topAt = (index: number) => {
    const at = Math.min(index, options.count())
    return learned.value ? tops.value[at] as number : at * guess
  }

  const rowAt = (place: number) => (learned.value
    ? indexAt(tops.value, place)
    : Math.min(Math.max(0, Math.floor(place / guess)), Math.max(0, options.count() - 1)))

  const range = computed<VirtualRange>((previous) => {
    const total = options.count()
    let next: VirtualRange = { start: 0, end: total }
    if (options.enabled()) {
      const first = rowAt(offset.value)
      const last = rowAt(offset.value + viewport.value - NOTICEABLE) + 1
      const shown = Math.max(0, last - first) + overscan * 2
      const start = Math.min(Math.max(0, first - overscan), Math.max(0, total - shown))
      next = { start, end: Math.min(total, start + shown) }
    }
    return previous && previous.start === next.start && previous.end === next.end ? previous : next
  })

  const before = computed(() => (options.enabled() ? topAt(range.value.start) : 0))
  const after = computed(() => (options.enabled() ? topAt(options.count()) - topAt(range.value.end) : 0))

  const topOf = (scroller: HTMLElement, list: HTMLElement) => (list === scroller
    ? 0
    : (list.getBoundingClientRect().top - scroller.getBoundingClientRect().top) / shrinkOf(list) + scroller.scrollTop)

  const learn = (list: HTMLElement, place: number): number => {
    const { start, end } = range.value
    const drawn = heightsIn(list, starts)
    if (drawn.length !== end - start || drawn.some(height => height <= 0)) {
      return 0
    }
    const own = heights.value.slice()
    const was = (at: number) => heights.value[start + at] as number
    const changed = drawn.filter((height, at) => Math.abs(height - was(at)) > NOTICEABLE).length
    if (changed === 0) {
      return 0
    }
    const familiar = drawn.filter((_, at) => was(at) > 0).length
    const resized = drawn.filter((height, at) => was(at) > 0 && Math.abs(height - was(at)) > NOTICEABLE).length
    const anchor = Math.min(end, Math.max(start, rowAt(Math.max(0, place))))
    const spacer = topAt(start)
    const inside = topAt(anchor) - spacer
    if (known.size === 0 || (familiar > 1 && resized > familiar / 2)) {
      known.clear()
      own.fill(0)
      guess = drawn.reduce((sum, height) => sum + height, 0) / drawn.length
    }
    const keys = options.keys?.()
    drawn.forEach((height, at) => {
      own[start + at] = height
      known.set(keys ? keys[start + at] : start + at, height)
    })
    learned.value = { base: base.value, heights: own }
    owed += topAt(start) - spacer
    return topAt(anchor) - topAt(start) - inside
  }

  const reach = (scroller: HTMLElement, listTop: number, index: number) => {
    const top = listTop + topAt(index)
    const bottom = listTop + topAt(index + 1)
    if (top < scroller.scrollTop) {
      scroller.scrollTop = top
    }
    else if (bottom > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTop = Math.min(top, bottom - scroller.clientHeight)
    }
  }

  const read = (redrawn: boolean) => {
    const scroller = options.scroller()
    const list = options.list()
    if (!scroller || !list || !options.enabled()) {
      return
    }
    const listTop = topOf(scroller, list)
    const shift = learn(list, scroller.scrollTop - listTop) + (redrawn ? owed : 0)
    if (redrawn) {
      owed = 0
    }
    const was = scroller.scrollTop
    if (aim !== null && aim < options.count()) {
      reach(scroller, listTop, aim)
      const { start, end } = range.value
      if (scroller.scrollTop === was && aim >= start && aim < end) {
        aim = null
      }
    }
    else if (redrawn && atEnd) {
      scroller.scrollTop = scroller.scrollHeight - scroller.clientHeight
    }
    else if (shift !== 0) {
      scroller.scrollTop = was + shift
    }
    offset.value = Math.max(0, scroller.scrollTop - listTop)
    viewport.value = scroller.clientHeight
  }

  const measure = () => read(false)

  const schedule = () => {
    if (!options.enabled()) {
      return
    }
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measure)
  }

  const onScroll = () => {
    const { scrollTop, clientHeight, scrollHeight } = listening as HTMLElement
    atEnd = scrollHeight > clientHeight && scrollTop + clientHeight >= scrollHeight - 1
    schedule()
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    listening?.removeEventListener('scroll', onScroll)
    listening?.style.removeProperty('overflow-anchor')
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
    scroller.addEventListener('scroll', onScroll, { passive: true })
    scroller.style.setProperty('overflow-anchor', 'none')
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
    if (!options.enabled() || options.count() === 0) {
      return
    }
    aim = Math.max(0, index)
    measure()
  }

  if (typeof document !== 'undefined') {
    let planned = 0
    watch([options.enabled, options.scroller, options.list], () => {
      const plan = ++planned
      void nextTick(() => plan === planned && start())
    }, { immediate: true, flush: 'post' })

    watch([range, before, after], () => read(true), { flush: 'post' })
    watch(options.count, schedule)
    onDispose(() => {
      planned++
      stop()
    })
  }

  return { range, before, after, scrollTo, measure }
}
