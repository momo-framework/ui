import { onDispose } from './dispose.ts'
import { ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'

export type Placement = 'bottom-start' | 'bottom-end' | 'bottom' | 'top-start' | 'top-end' | 'top' | 'right-start' | 'left-start'

interface Options {
  placement?: Placement
  offset?: number
  matchWidth?: boolean
  width?: string
}

export function useFloating(anchor: Ref<HTMLElement | null | undefined>, floating: Ref<HTMLElement | null | undefined>, open: Ref<boolean>, input: MaybeRefOrGetter<Options> = {}) {
  const style = ref<Record<string, string>>({ position: 'fixed', top: '0px', left: '0px' })
  const placement = ref<Placement>(toValue(input).placement ?? 'bottom-start')
  let frame = 0
  let ceiling: number | undefined

  const update = () => {
    const a = anchor.value
    const f = floating.value
    if (!a || !f) {
      return
    }
    const options = toValue(input)

    const rect = a.getBoundingClientRect()
    const size = { width: f.offsetWidth, height: f.offsetHeight }
    const gap = options.offset ?? 4
    const view = { width: window.innerWidth, height: window.innerHeight }
    const [first, given = 'center'] = (options.placement ?? 'bottom-start').split('-') as [string, string?]
    const rtl = getComputedStyle(a).direction === 'rtl'
    const mirror: Record<string, string> = { left: 'right', right: 'left', start: 'end', end: 'start' }
    const initial = rtl ? (mirror[first] ?? first) : first
    const align = rtl && (initial === 'bottom' || initial === 'top') ? (mirror[given] ?? given) : given
    let side = initial

    if (side === 'bottom' && rect.bottom + gap + size.height > view.height && rect.top - gap - size.height >= 0) {
      side = 'top'
    }
    else if (side === 'top' && rect.top - gap - size.height < 0) {
      side = 'bottom'
    }
    else if (side === 'right' && rect.right + gap + size.width > view.width) {
      side = 'left'
    }
    else if (side === 'left' && rect.left - gap - size.width < 0) {
      side = 'right'
    }

    let top = 0
    let left = 0
    if (side === 'bottom' || side === 'top') {
      top = side === 'bottom' ? rect.bottom + gap : rect.top - gap - size.height
      left = align === 'start' ? rect.left : align === 'end' ? rect.right - size.width : rect.left + rect.width / 2 - size.width / 2
    }
    else {
      left = side === 'right' ? rect.right + gap : rect.left - gap - size.width
      top = rect.top
    }

    left = Math.min(Math.max(8, left), Math.max(8, view.width - size.width - 8))
    top = Math.min(Math.max(8, top), Math.max(8, view.height - size.height - 8))

    placement.value = (align === 'center' ? side : `${side}-${align}`) as Placement
    style.value = {
      position: 'fixed',
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      ...(options.width ? { width: options.width } : options.matchWidth ? { width: `${Math.round(rect.width)}px` } : {}),
      ...layerAbove(ceiling ??= highestLayer(a), f, style.value.zIndex),
    }
  }

  const schedule = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }

  const scrolled = (event: Event) => {
    if (!(event.target instanceof Node && floating.value?.contains(event.target))) {
      schedule()
    }
  }

  let resized: ResizeObserver | null = null

  const listen = () => {
    window.addEventListener('scroll', scrolled, true)
    window.addEventListener('resize', schedule)
    if (typeof ResizeObserver !== 'undefined' && floating.value) {
      resized = new ResizeObserver(schedule)
      resized.observe(floating.value)
      if (anchor.value) {
        resized.observe(anchor.value)
      }
    }
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    ceiling = undefined
    window.removeEventListener('scroll', scrolled, true)
    window.removeEventListener('resize', schedule)
    resized?.disconnect()
    resized = null
  }

  watch(open, (value) => {
    if (typeof window === 'undefined') {
      return
    }
    stop()
    if (value) {
      update()
      listen()
    }
  }, { immediate: true, flush: 'post' })

  watch(() => toValue(input).placement, () => open.value && schedule())

  onDispose(stop)

  return { style, placement, update }
}

function ownLayer(floating: HTMLElement, raisedTo: string | undefined): number {
  const inline = floating.style.zIndex
  const raisedByUs = raisedTo !== undefined && inline === raisedTo
  if (raisedByUs) {
    floating.style.zIndex = ''
  }
  const own = Number.parseInt(getComputedStyle(floating).zIndex, 10)
  if (raisedByUs) {
    floating.style.zIndex = inline
  }
  return own
}

function highestLayer(anchor: HTMLElement): number {
  let highest = 0
  for (let el: HTMLElement | null = anchor.parentElement; el; el = el.parentElement) {
    const z = Number.parseInt(getComputedStyle(el).zIndex, 10)
    if (Number.isFinite(z) && z > highest) {
      highest = z
    }
  }
  return highest
}

function layerAbove(highest: number, floating: HTMLElement, raisedTo: string | undefined): Record<string, string> {
  const own = ownLayer(floating, raisedTo)
  return highest > 0 && (!Number.isFinite(own) || own <= highest) ? { zIndex: String(highest + 1) } : {}
}
