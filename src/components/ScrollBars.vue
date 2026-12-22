<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { useOverflow } from '../composables/overflow.ts'
import { holdsWhenMirrored, scrollAt, thumbOf } from '../lib/scroll-bars.ts'
import type { ScrollAxis, ScrollSize, Thumb } from '../lib/scroll-bars.ts'

export type ScrollBarsType = 'hover' | 'scroll' | 'always'

withDefaults(defineProps<{
  type?: ScrollBarsType
  as?: string
}>(), { type: 'hover', as: 'div' })

const REST = 800
const AXES: ScrollAxis[] = ['block', 'inline']

const root = useTemplateRef<HTMLElement>('root')
const thumbs = reactive<Record<ScrollAxis, Thumb | null>>({ block: null, inline: null })
const tracks = reactive<Record<ScrollAxis, number>>({ block: 0, inline: 0 })
const place = reactive({ 'insetBlockStart': '0px', 'insetBlockEnd': '0px', 'insetInlineStart': '0px', 'insetInlineEnd': '0px', 'marginBlockStart': '0px', 'marginInlineStart': '0px', '--_x': '0px', '--_y': '0px' })
const mirrored = ref(false)
const placed = ref(false)
let drifts = false
const scrolling = ref(false)
const held = ref<ScrollAxis | null>(null)
let sizes: Record<ScrollAxis, ScrollSize> = { block: { view: 0, full: 0 }, inline: { view: 0, full: 0 } }
let scroller: HTMLElement | null = null
let rest: ReturnType<typeof setTimeout> | undefined
let frame = 0
let grip = 0

const scrolled = (element: HTMLElement, axis: ScrollAxis) => (axis === 'block' ? element.scrollTop : Math.abs(element.scrollLeft))

function follow(element: HTMLElement): void {
  AXES.forEach(axis => (thumbs[axis] = thumbOf(sizes[axis], tracks[axis], scrolled(element, axis))))
}

function measure(): void {
  const element = scroller as HTMLElement
  const bars = root.value as HTMLElement
  const computed = getComputedStyle(element)
  const scrolls = (overflow: string) => overflow === 'auto' || overflow === 'scroll'
  mirrored.value = computed.direction === 'rtl'
  drifts = mirrored.value && !holdsWhenMirrored()
  bars.style.display = 'none'
  sizes = {
    block: { view: element.clientHeight, full: scrolls(computed.overflowY) ? element.scrollHeight : 0 },
    inline: { view: element.clientWidth, full: scrolls(computed.overflowX) ? element.scrollWidth : 0 },
  }
  bars.style.display = ''
  const flex = computed.display.endsWith('flex')
  const row = flex && computed.flexDirection.startsWith('row')
  place.insetBlockStart = computed.paddingBlockStart
  place.insetBlockEnd = computed.paddingBlockEnd
  place.insetInlineStart = drifts ? 'auto' : computed.paddingInlineStart
  place.insetInlineEnd = drifts ? 'auto' : computed.paddingInlineEnd
  place.marginBlockStart = flex && !row ? `-${parseFloat(computed.rowGap) || 0}px` : '0px'
  place.marginInlineStart = row ? `-${parseFloat(computed.columnGap) || 0}px` : '0px'
  const both = AXES.every(axis => sizes[axis].full - sizes[axis].view > 1)
  const corner = both ? parseFloat(getComputedStyle(bars).lineHeight) || 0 : 0
  tracks.block = sizes.block.view - corner
  tracks.inline = sizes.inline.view - corner
  follow(element)
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => settle(element, bars))
}

function settle(element: HTMLElement, bars: HTMLElement): void {
  const inside = bars.offsetParent === element
  const left = bars.offsetLeft - (inside ? 0 : element.offsetLeft + element.clientLeft) - element.scrollLeft
  const top = bars.offsetTop - (inside ? 0 : element.offsetTop + element.clientTop) - element.scrollTop
  place['--_x'] = `${mirrored.value ? left - element.clientWidth : -left}px`
  place['--_y'] = `${-top}px`
  placed.value = true
}

function moved(): void {
  const element = scroller as HTMLElement
  follow(element)
  if (drifts) {
    settle(element, root.value as HTMLElement)
  }
  scrolling.value = true
  clearTimeout(rest)
  rest = setTimeout(() => (scrolling.value = false), REST)
}

const pointAt = (event: PointerEvent, track: HTMLElement, axis: ScrollAxis) => {
  const box = track.getBoundingClientRect()
  return axis === 'block' ? event.clientY - box.top : mirrored.value ? box.right - event.clientX : event.clientX - box.left
}

let holder: number | null = null

function drag(event: PointerEvent, axis: ScrollAxis): void {
  if (held.value !== axis || event.pointerId !== holder) {
    return
  }
  const to = scrollAt(sizes[axis], tracks[axis], (thumbs[axis] as Thumb).size, pointAt(event, event.currentTarget as HTMLElement, axis) - grip)
  ;(scroller as HTMLElement).scrollTo({ [axis === 'block' ? 'top' : 'left']: axis === 'inline' && mirrored.value ? -to : to, behavior: 'instant' })
}

function letGo(event: PointerEvent): void {
  if (event.pointerId === holder) {
    held.value = null
    holder = null
  }
}

function hold(event: PointerEvent, axis: ScrollAxis): void {
  if (event.button !== 0 || held.value !== null) {
    return
  }
  event.preventDefault()
  const track = event.currentTarget as HTMLElement
  const { size, offset } = thumbs[axis] as Thumb
  const at = pointAt(event, track, axis)
  track.setPointerCapture(event.pointerId)
  held.value = axis
  holder = event.pointerId
  grip = at >= offset && at <= offset + size ? at - offset : size / 2
  drag(event, axis)
}

useOverflow(() => (scroller = (root.value as HTMLElement).parentElement as HTMLElement), measure)

onMounted(() => scroller?.addEventListener('scroll', moved, { passive: true }))

onBeforeUnmount(() => {
  clearTimeout(rest)
  cancelAnimationFrame(frame)
  scroller?.removeEventListener('scroll', moved)
})
</script>

<template>
  <component :is="as" ref="root" class="m-scroll-bars" role="presentation" aria-hidden="true" data-scope="scroll-bars" data-part="root" :data-type="type" :data-mirrored="mirrored ? '' : undefined" :data-scrolling="scrolling ? '' : undefined" :style="place">
    <template v-for="axis in AXES" :key="axis">
      <span
        v-if="placed && thumbs[axis]"
        data-scope="scroll-bars"
        data-part="track"
        :data-axis="axis"
        :data-held="held === axis ? '' : undefined"
        :style="{ '--_track': `${tracks[axis]}px`, '--_far': `${axis === 'block' ? sizes.inline.view : sizes.block.view}px`, '--_size': `${thumbs[axis]!.size}px`, '--_at': `${mirrored && axis === 'inline' ? -thumbs[axis]!.offset : thumbs[axis]!.offset}px` }"
        @pointerdown="hold($event, axis)"
        @pointermove="drag($event, axis)"
        @lostpointercapture="letGo"
      >
        <span data-scope="scroll-bars" data-part="thumb" />
      </span>
    </template>
  </component>
</template>
