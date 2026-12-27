import { onDispose } from './dispose.ts'
import { useTopLayer } from './top-layer.ts'
import { ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'

export type Placement = 'bottom-start' | 'bottom-end' | 'bottom' | 'top-start' | 'top-end' | 'top' | 'right-start' | 'left-start'

export interface FloatingOptions {
  placement?: Placement
  offset?: number
  matchWidth?: boolean
  width?: string
  topLayer?: boolean
}

type Element = HTMLElement | null | undefined

const AREA: Record<Placement, string> = {
  'bottom-start': 'block-end span-inline-end',
  'bottom-end': 'block-end span-inline-start',
  'bottom': 'block-end',
  'top-start': 'block-start span-inline-end',
  'top-end': 'block-start span-inline-start',
  'top': 'block-start',
  'right-start': 'inline-end span-block-end',
  'left-start': 'inline-start span-block-end',
}

const BLOCK_FIRST = 'flip-block, flip-inline, flip-block flip-inline'
const INLINE_FIRST = 'flip-inline, flip-block, flip-inline flip-block'

export function anchorPositioning(): boolean {
  return typeof CSS !== 'undefined' && CSS.supports('position-area: block-end') && CSS.supports('position-try-fallbacks: flip-block')
}

const ANCHORED = ['position-anchor', 'position-area', 'position-try-fallbacks']

let anchors = 0

interface AnchorName {
  name: string
  before: string
  users: number
}

const names = new WeakMap<HTMLElement, AnchorName>()

function takeAnchor(el: HTMLElement): string {
  const known = names.get(el)
  if (known) {
    known.users++
    return known.name
  }
  const name = `--m-anchor-${++anchors}`
  names.set(el, { name, before: el.style.getPropertyValue('anchor-name'), users: 1 })
  el.style.setProperty('anchor-name', name)
  return name
}

function giveAnchor(el: HTMLElement): void {
  const known = names.get(el) as AnchorName
  if (--known.users > 0) {
    return
  }
  names.delete(el)
  if (known.before) {
    el.style.setProperty('anchor-name', known.before)
  }
  else {
    el.style.removeProperty('anchor-name')
  }
}

interface View {
  top: number
  left: number
  width: number
  height: number
}

function visibleView(): View {
  const visual = window.visualViewport
  return visual
    ? { top: visual.offsetTop, left: visual.offsetLeft, width: visual.width, height: visual.height }
    : { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight }
}

const KEYBOARD = 120

function overKeyboard(): boolean {
  const visual = window.visualViewport
  return Boolean(visual && visual.scale === 1 && window.innerHeight - visual.height > KEYBOARD)
}

export function useFloating(anchor: Ref<Element>, floating: Ref<Element>, open: Ref<boolean>, input: MaybeRefOrGetter<FloatingOptions> = {}) {
  const style = ref<Record<string, string>>({ position: 'fixed', top: '0px', left: '0px' })
  const placement = ref<Placement>(toValue(input).placement ?? 'bottom-start')
  let frame = 0
  let ceiling: number | undefined
  let named: { el: HTMLElement, name: string } | undefined

  useTopLayer(() => floating.value, () => toValue(input).topLayer === true && open.value)

  const anchored = (a: HTMLElement, f: HTMLElement, options: FloatingOptions) => {
    if (named?.el !== a) {
      release()
      named = { el: a, name: takeAnchor(a) }
    }
    const wanted = options.placement ?? 'bottom-start'
    const block = !wanted.startsWith('right') && !wanted.startsWith('left')
    style.value = {
      'position': 'fixed',
      'position-anchor': named.name,
      'position-area': AREA[wanted],
      'position-try-fallbacks': block ? BLOCK_FIRST : INLINE_FIRST,
      'inset': 'auto',
      'margin': block ? `${options.offset ?? 4}px 0` : `0 ${options.offset ?? 4}px`,
      ...(options.width ? { width: options.width } : options.matchWidth ? { width: 'anchor-size(width)' } : {}),
      ...layerAbove(ceiling ??= highestLayer(a), f, style.value.zIndex),
    }
    readSide()
  }

  const readSide = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const a = anchor.value
      const f = floating.value
      const wanted = toValue(input).placement ?? 'bottom-start'
      if (a && f) {
        placement.value = drawnSide(a.getBoundingClientRect(), f.getBoundingClientRect(), !wanted.startsWith('right') && !wanted.startsWith('left'))
      }
    })
  }

  const computed = (a: HTMLElement, f: HTMLElement, options: FloatingOptions) => {
    const rect = a.getBoundingClientRect()
    const gap = options.offset ?? 4
    const view = visibleView()
    const room = overKeyboard() ? Math.max(0, Math.round(Math.max(view.top + view.height - rect.bottom, rect.top - view.top) - gap - 8)) : undefined
    const size = { width: f.offsetWidth, height: Math.min(f.offsetHeight, room ?? Infinity) }
    const [first, given = 'center'] = (options.placement ?? 'bottom-start').split('-') as [string, string?]
    const rtl = getComputedStyle(a).direction === 'rtl'
    const mirror: Record<string, string> = { left: 'right', right: 'left', start: 'end', end: 'start' }
    const initial = rtl ? (mirror[first] ?? first) : first
    const align = rtl && (initial === 'bottom' || initial === 'top') ? (mirror[given] ?? given) : given
    let side = initial

    const bottom = view.top + view.height
    const right = view.left + view.width
    if (side === 'bottom' && rect.bottom + gap + size.height > bottom && rect.top - gap - size.height >= view.top) {
      side = 'top'
    }
    else if (side === 'top' && rect.top - gap - size.height < view.top) {
      side = 'bottom'
    }
    else if (side === 'right' && rect.right + gap + size.width > right) {
      side = 'left'
    }
    else if (side === 'left' && rect.left - gap - size.width < view.left) {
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

    left = Math.min(Math.max(view.left + 8, left), Math.max(view.left + 8, right - size.width - 8))
    top = Math.min(Math.max(view.top + 8, top), Math.max(view.top + 8, bottom - size.height - 8))

    placement.value = (align === 'center' ? side : `${side}-${align}`) as Placement
    style.value = {
      position: 'fixed',
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      ...(room === undefined ? {} : { '--_room': `${room}px` }),
      ...(options.width ? { width: options.width } : options.matchWidth ? { width: `${Math.round(rect.width)}px` } : {}),
      ...layerAbove(ceiling ??= highestLayer(a), f, style.value.zIndex),
    }
  }

  const byAnchor = () => anchorPositioning() && !overKeyboard()

  const update = () => {
    const a = anchor.value
    const f = floating.value
    if (a && f) {
      if (!byAnchor()) {
        release()
      }
      ;(byAnchor() ? anchored : computed)(a, f, toValue(input))
    }
  }

  const schedule = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }

  let follow = schedule

  const scrolled = (event: Event) => {
    if (!(event.target instanceof Node && floating.value?.contains(event.target))) {
      follow()
    }
  }

  let resized: ResizeObserver | null = null

  const listen = () => {
    follow = () => (byAnchor() && named ? readSide : schedule)()
    window.addEventListener('scroll', scrolled, true)
    window.addEventListener('resize', follow)
    window.visualViewport?.addEventListener('resize', follow)
    window.visualViewport?.addEventListener('scroll', follow)
    if (anchorPositioning()) {
      return
    }
    if (typeof ResizeObserver !== 'undefined' && floating.value) {
      resized = new ResizeObserver(schedule)
      resized.observe(floating.value)
      if (anchor.value) {
        resized.observe(anchor.value)
      }
    }
  }

  const release = () => {
    if (named) {
      giveAnchor(named.el)
      named = undefined
    }
  }

  const pin = () => {
    const f = floating.value
    if (!f || !named) {
      return
    }
    const { zIndex } = style.value
    const drawn = f.getBoundingClientRect()
    style.value = {
      position: 'fixed',
      inset: 'auto',
      top: `${exact(drawn.top, f.offsetTop)}px`,
      left: `${exact(drawn.left, f.offsetLeft)}px`,
      width: getComputedStyle(f).width,
      margin: '0px',
      ...(zIndex ? { zIndex } : {}),
    }
    ANCHORED.forEach(name => f.style.removeProperty(name))
    Object.assign(f.style, style.value)
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    ceiling = undefined
    window.removeEventListener('scroll', scrolled, true)
    window.removeEventListener('resize', follow)
    window.visualViewport?.removeEventListener('resize', follow)
    window.visualViewport?.removeEventListener('scroll', follow)
    resized?.disconnect()
    resized = null
  }

  watch([open, anchor, floating], ([value]) => {
    if (typeof window === 'undefined') {
      return
    }
    stop()
    if (value) {
      update()
      listen()
    }
    else {
      release()
    }
  }, { immediate: true, flush: 'post' })

  watch(open, value => value || pin(), { flush: 'sync' })

  watch(() => {
    const { placement: wanted, offset, matchWidth, width } = toValue(input)
    return `${wanted}|${offset}|${matchWidth}|${width}`
  }, () => open.value && schedule())

  onDispose(() => {
    stop()
    release()
  })

  return { style, placement, update }
}

function drawnSide(anchor: DOMRect, floating: DOMRect, block: boolean): Placement {
  if (!block) {
    return middle(floating.left, floating.width) >= middle(anchor.left, anchor.width) ? 'right-start' : 'left-start'
  }
  const side = middle(floating.top, floating.height) >= middle(anchor.top, anchor.height) ? 'bottom' : 'top'
  const align = Math.abs(floating.left - anchor.left) < 1 ? '-start' : Math.abs(floating.right - anchor.right) < 1 ? '-end' : ''
  return `${side}${align}` as Placement
}

function exact(drawn: number, laidOut: number): number {
  return Math.abs(drawn - laidOut) < 1 ? drawn : laidOut
}

function middle(start: number, size: number): number {
  return start + size / 2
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
