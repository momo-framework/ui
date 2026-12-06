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
  text: string
  placement?: Placement
  delay?: number
  disabled?: boolean
  pt?: PassThrough<'root' | 'content'>
  unstyled?: boolean
}>(), { placement: 'top', delay: 400 })

const part = usePart('tooltip', props)
const id = useId()
const open = ref(false)
const anchor = ref<HTMLElement>()
const tip = ref<HTMLElement>()
const { style, placement: side } = useFloating(anchor, tip, open, () => ({ topLayer: !part.unstyled.value, placement: props.placement, offset: 6 }))
const GRACE = 120
const { later, close: hide, cancel: stay } = useDelayedOpen(open, () => props.disabled)
const show = (now = false) => later(true, now ? 0 : props.delay)
const linger = () => later(false, GRACE)
const hover = (event: PointerEvent) => event.pointerType !== 'touch' && show()
useDismiss(open, () => [anchor.value, tip.value], hide, { outside: false })

const describe = () => {
  const trigger = anchor.value?.firstElementChild
  if (props.disabled) {
    trigger?.removeAttribute('aria-describedby')
    hide()
  }
  else {
    trigger?.setAttribute('aria-describedby', id)
  }
}

watch(() => props.disabled, describe)
onMounted(describe)

const mounted = useMounted()
</script>

<template>
  <span
    ref="anchor"
    v-bind="part('root')"
    @pointerenter="hover"
    @pointerleave="linger"
    @focusin="show(true)"
    @focusout="hide"
  >
    <slot />
    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="tooltip" :placement="side">
        <span v-show="open" :id="id" ref="tip" v-bind="part('content')" :class="part.styled('m-tooltip-content')" role="tooltip" :style="style" @pointerenter="stay" @pointerleave="linger">
          {{ text }}
        </span>
      </OverlayTransition>
    </Teleport>
  </span>
</template>
