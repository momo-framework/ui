<script setup lang="ts" generic="T">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useT } from '../config.ts'
import { watchVisible } from '../composables/visible.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{
  items: T[]
  label: string
  perView?: number
  loop?: boolean
  dots?: boolean
  pt?: PassThrough<'root' | 'viewport' | 'track' | 'slide' | 'nav' | 'dots' | 'dot'>
  unstyled?: boolean
}>(), { perView: 1, loop: false, dots: true })

const index = defineModel<number>('index', { default: 0 })

defineSlots<{
  default: (props: { item: T, index: number, active: boolean }) => unknown
}>()

const part = usePart('carousel', props)
const t = useT()
const id = useId()
const viewport = ref<HTMLElement>()
const last = computed(() => Math.max(0, props.items.length - props.perView))
const canPrevious = computed(() => last.value > 0 && (props.loop || index.value > 0))
const canNext = computed(() => last.value > 0 && (props.loop || index.value < last.value))
const stops: (() => void)[] = []
let scrolling = false
let settle: ReturnType<typeof setTimeout> | undefined
const SETTLE = 400

function go(to: number): void {
  const next = props.loop ? (to + last.value + 1) % (last.value + 1) : Math.min(Math.max(to, 0), last.value)
  index.value = next
}

function settled(): void {
  scrolling = false
  clearTimeout(settle)
}

function show(value: number, smooth: boolean): void {
  const box = viewport.value as HTMLElement
  const slide = box.querySelectorAll<HTMLElement>('[data-part="slide"]')[value]
  if (!slide) {
    return
  }
  const rtl = getComputedStyle(box).direction === 'rtl'
  const [slideBox, frame] = [slide.getBoundingClientRect(), box.getBoundingClientRect()]
  const left = box.scrollLeft + (rtl ? slideBox.right - frame.right : slideBox.left - frame.left)
  scrolling = true
  box.scrollTo({ left, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })
  clearTimeout(settle)
  settle = setTimeout(settled, SETTLE)
}

watch(index, value => show(value, true))

watch(last, (value) => {
  if (index.value > value) {
    index.value = value
  }
})

onMounted(() => {
  const box = viewport.value as HTMLElement
  if (index.value > 0) {
    void nextTick(() => show(index.value, false))
  }
  box.addEventListener('scrollend', settled)
  for (const kind of ['pointerdown', 'wheel', 'touchstart'] as const) {
    box.addEventListener(kind, settled, { passive: true })
  }
  stops.push(watchVisible(box, '[data-part="slide"]', (slides) => {
    if (!scrolling) {
      index.value = Math.min(Number(slides[0]?.dataset.index), last.value)
    }
  }))
})

onBeforeUnmount(() => {
  clearTimeout(settle)
  stops.forEach(stop => stop())
})
</script>

<template>
  <section v-bind="part('root')" :aria-roledescription="t('carousel')" :aria-label="label" :style="{ '--_per-view': perView }">
    <div :id="`${id}-viewport`" ref="viewport" v-bind="part('viewport')" tabindex="0" :aria-label="label" aria-live="polite">
      <div v-bind="part('track')">
        <div
          v-for="(item, at) in items"
          :key="at"
          v-bind="part('slide', { active: at >= index && at < index + perView })"
          role="group"
          :aria-roledescription="t('slide_kind')"
          :aria-label="t('slide', { index: at + 1, count: items.length })"
          :data-index="at"
        >
          <slot :item="item" :index="at" :active="at >= index && at < index + perView" />
        </div>
      </div>
    </div>
    <button v-bind="part('nav', { direction: 'previous' })" type="button" :aria-controls="`${id}-viewport`" :aria-label="t('previous_slide')" :disabled="!canPrevious" @click="go(index - 1)">
      <Icon :name="ICON.chevronLeft" />
    </button>
    <button v-bind="part('nav', { direction: 'next' })" type="button" :aria-controls="`${id}-viewport`" :aria-label="t('next_slide')" :disabled="!canNext" @click="go(index + 1)">
      <Icon :name="ICON.chevronRight" />
    </button>
    <div v-if="dots && last > 0" v-bind="part('dots')">
      <button
        v-for="at in last + 1"
        :key="at"
        v-bind="part('dot', { active: at - 1 === index })"
        type="button"
        :aria-label="t('slide', { index: at, count: last + 1 })"
        :aria-current="at - 1 === index ? 'true' : undefined"
        @click="go(at - 1)"
      />
    </div>
  </section>
</template>
