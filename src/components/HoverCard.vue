<script setup lang="ts">
import { onMounted, ref, useId, watch } from 'vue'
import { useDelayedOpen } from '../composables/delay.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { useMounted } from '../composables/mounted.ts'
import { useFloating } from '../composables/floating.ts'
import type { Placement } from '../composables/floating.ts'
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
const id = useId()
const anchor = ref<HTMLElement>()
const card = ref<HTMLElement>()
const { style, placement: side } = useFloating(anchor, card, open, () => ({ topLayer: !part.unstyled.value, placement: props.placement, offset: 8 }))
const { later, close, cancel: stay } = useDelayedOpen(open, () => props.disabled)
const show = () => later(true, props.openDelay)
const hide = () => later(false, props.closeDelay)
const hover = (event: PointerEvent) => event.pointerType !== 'touch' && show()
const leave = (event: FocusEvent) => !card.value?.contains(event.relatedTarget as Node | null) && hide()
useDismiss(open, () => [anchor.value, card.value], close, { outside: false })

watch(() => props.disabled, value => value && close())

onMounted(() => anchor.value?.firstElementChild?.setAttribute('aria-describedby', id))

const mounted = useMounted()
</script>

<template>
  <span
    ref="anchor"
    v-bind="part('root', { open })"
    @pointerenter="hover"
    @pointerleave="hide"
    @focusin="show"
    @focusout="leave"
  >
    <slot />
    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="popover" :placement="side">
        <div
          v-show="open"
          :id="id"
          ref="card"
          v-bind="part('content')"
          :class="part.styled('m-hover-card-content')"
          :style="{ ...style, width }"
          @pointerenter="stay"
          @pointerleave="hide"
          @focusin="stay"
          @focusout="leave"
        >
          <slot name="content" />
        </div>
      </OverlayTransition>
    </Teleport>
  </span>
</template>
