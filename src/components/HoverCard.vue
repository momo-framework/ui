<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { useDelayedOpen } from '../composables/delay.ts'
import { useDescription } from '../composables/description.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { focusable, focusShown } from '../composables/focus.ts'
import { useMounted } from '../composables/mounted.ts'
import { useFloating } from '../composables/floating.ts'
import type { Placement } from '../composables/floating.ts'
import { useScopeAttrs } from '../state/theme-scope.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import OverlayTransition from './OverlayTransition.vue'

const props = withDefaults(defineProps<{
  placement?: Placement
  openDelay?: number
  closeDelay?: number
  width?: string
  disabled?: boolean
  pt?: PassThrough<'root' | 'content'>
  unstyled?: boolean
}>(), { placement: 'bottom-start', openDelay: 600, closeDelay: 300 })

const open = defineModel<boolean>('open', { default: false })

defineSlots<{
  default?: () => unknown
  content?: () => unknown
}>()

const part = usePart('hover-card', props)
const themeAttrs = useScopeAttrs()
const id = useId()
const anchor = ref<HTMLElement>()
const card = ref<HTMLElement>()
const { style, placement: side } = useFloating(anchor, card, open, () => ({ topLayer: !part.unstyled.value, placement: props.placement, offset: 8 }))
const { later, close, cancel: stay } = useDelayedOpen(open, () => props.disabled)
const within = (target: EventTarget | null) => [anchor.value, card.value].some(element => element?.contains(target as Node | null))
let pointed = false
let focused = false
let returning = false

const release = () => pointed || focused || later(false, props.closeDelay)

function pointer(event: PointerEvent): void {
  if (event.pointerType !== 'touch') {
    pointed = true
    later(true, props.openDelay)
  }
}

function pointerInside(): void {
  pointed = true
  stay()
}

function pointerGone(): void {
  pointed = false
  release()
}

function focus(event: FocusEvent): void {
  if (!returning && focusShown(event)) {
    focused = true
    later(true, props.openDelay)
  }
}

function focusInside(): void {
  focused = true
  stay()
}

function focusGone(event: FocusEvent): void {
  if (!within(event.relatedTarget)) {
    focused = false
    release()
  }
}

function dismiss(): void {
  if (card.value?.contains(document.activeElement)) {
    returning = true
    focusable(anchor.value as HTMLElement)[0]?.focus({ preventScroll: true })
    returning = false
  }
  pointed = false
  focused = false
  close()
}

useDismiss(open, () => [anchor.value, card.value], dismiss, { outside: false })
useDescription(anchor, id, open, () => open.value)
watch(() => props.disabled, value => value && dismiss())

const mounted = useMounted()
</script>

<template>
  <span
    ref="anchor"
    v-bind="part('root', { open })"
    @pointerenter="pointer"
    @pointerleave="pointerGone"
    @focusin="focus"
    @focusout="focusGone"
  >
    <slot />
    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="popover" :placement="side">
        <div
          v-if="open"
          :id="id"
          ref="card"
          v-bind="{ ...themeAttrs, ...part('content') }"
          :class="part.styled('m-hover-card-content')"
          :style="{ ...style, width }"
          @pointerenter="pointerInside"
          @pointerleave="pointerGone"
          @focusin="focusInside"
          @focusout="focusGone"
        >
          <slot name="content" />
        </div>
      </OverlayTransition>
    </Teleport>
  </span>
</template>
