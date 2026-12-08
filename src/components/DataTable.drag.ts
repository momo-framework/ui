import { nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'
import type { Ref, StyleValue } from 'vue'

const EDGE = 48
const SPEED = 16
const SETTLE_MS = 240

export interface RowDragOptions<Key> {
  rows: () => HTMLElement[]
  keyOf: (row: HTMLElement) => Key
  order: () => Key[]
  drop: (key: Key, to: number) => void
}

function scrollerOf(element: HTMLElement): HTMLElement {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node
    }
  }
  return document.scrollingElement as HTMLElement
}

function frameOf(scroller: HTMLElement) {
  return scroller === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : scroller.getBoundingClientRect()
}

export function edgeSpeed(y: number, frame: { top: number, bottom: number }): number {
  if (y < frame.top + EDGE) {
    return -SPEED * Math.min(1, (frame.top + EDGE - y) / EDGE)
  }
  if (y > frame.bottom - EDGE) {
    return SPEED * Math.min(1, (y - frame.bottom + EDGE) / EDGE)
  }
  return 0
}

export interface RowDrag<Key> {
  dragging: Ref<Key | null>
  settling: Ref<Key | null>
  instant: Ref<boolean>
  shift: (key: Key) => StyleValue | undefined
  grab: (key: Key, event: PointerEvent) => void
}

export function useRowDrag<Key extends string | number>(options: RowDragOptions<Key>): RowDrag<Key> {
  const dragging = ref(null) as Ref<Key | null>
  const settling = ref(null) as Ref<Key | null>
  const instant = ref(false)
  const offsets = shallowRef(new Map<Key, number>())

  let from = 0
  let target = 0
  let height = 0
  let startY = 0
  let pointerY = 0
  let startScroll = 0
  let above = 0
  let below = 0
  let scroller = undefined as unknown as HTMLElement
  let frame = 0
  let rest: ReturnType<typeof setTimeout> | undefined

  const scrolled = () => scroller.scrollTop - startScroll

  function place() {
    const key = dragging.value as Key
    const order = options.order()
    const drawn = options.rows().map((row) => {
      const at = options.keyOf(row)
      const box = row.getBoundingClientRect()
      return { key: at, index: order.indexOf(at), middle: box.top - (offsets.value.get(at) ?? 0) + box.height / 2 }
    })
    const start = (drawn[0] as { index: number }).index
    const passed = drawn.filter(row => row.key !== key && row.middle < pointerY).length
    target = start - (from < start ? 1 : 0) + passed
    const next = new Map<Key, number>([[key, Math.min(below, Math.max(-above, pointerY - startY + scrolled()))]])
    drawn.forEach(({ key: at, index }) => {
      if (index > from && index <= target) {
        next.set(at, -height)
      }
      else if (index < from && index >= target) {
        next.set(at, height)
      }
    })
    offsets.value = next
  }

  function follow() {
    const speed = edgeSpeed(pointerY, frameOf(scroller))
    if (speed !== 0) {
      scroller.scrollTop += speed
      place()
    }
    frame = requestAnimationFrame(follow)
  }

  function move(event: PointerEvent) {
    pointerY = event.clientY
    place()
  }

  function key(event: KeyboardEvent) {
    if (event.code === 'Escape') {
      event.preventDefault()
      cancel()
    }
  }

  function listen(on: boolean) {
    const method = on ? 'addEventListener' : 'removeEventListener'
    window[method]('pointermove', move as EventListener)
    window[method]('pointerup', drop)
    window[method]('pointercancel', cancel)
    window[method]('keydown', key as EventListener)
    if (!on) {
      cancelAnimationFrame(frame)
    }
  }

  function settle(key: Key) {
    settling.value = key
    clearTimeout(rest)
    rest = setTimeout(() => (settling.value = null), SETTLE_MS)
  }

  const rowOf = (key: Key) => options.rows().find(row => options.keyOf(row) === key)

  function grab(key: Key, event: PointerEvent) {
    if (event.button !== 0) {
      return
    }
    event.preventDefault()
    from = options.order().indexOf(key)
    target = from
    const box = (rowOf(key) as HTMLElement).getBoundingClientRect()
    const rows = options.rows()
    height = box.height
    above = box.top - (rows[0] as HTMLElement).getBoundingClientRect().top
    below = (rows.at(-1) as HTMLElement).getBoundingClientRect().bottom - box.bottom
    startY = event.clientY
    pointerY = event.clientY
    scroller = scrollerOf(event.currentTarget as HTMLElement)
    startScroll = scroller.scrollTop
    dragging.value = key
    offsets.value = new Map([[key, 0]])
    listen(true)
    frame = requestAnimationFrame(follow)
  }

  async function drop() {
    listen(false)
    const key = dragging.value as Key
    const shownAt = rowOf(key)?.getBoundingClientRect().top
    dragging.value = null
    if (target === from) {
      offsets.value = new Map()
      settle(key)
      return
    }
    instant.value = true
    offsets.value = new Map()
    options.drop(key, target)
    await nextTick()
    const landed = rowOf(key)
    offsets.value = landed && shownAt !== undefined ? new Map([[key, shownAt - landed.getBoundingClientRect().top]]) : new Map()
    requestAnimationFrame(() => {
      instant.value = false
      offsets.value = new Map()
      settle(key)
    })
  }

  function cancel() {
    const key = dragging.value as Key
    listen(false)
    dragging.value = null
    offsets.value = new Map()
    settle(key)
  }

  onBeforeUnmount(() => {
    listen(false)
    clearTimeout(rest)
  })

  return {
    dragging,
    settling,
    instant,
    shift: (key: Key) => {
      const offset = offsets.value.get(key)
      return offset === undefined ? undefined : { transform: `translate3d(0, ${offset}px, 0)` }
    },
    grab,
  }
}
