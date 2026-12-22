<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { useDelayedOpen } from '../composables/delay.ts'
import { useDescription } from '../composables/description.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { focusShown } from '../composables/focus.ts'
import { useMounted } from '../composables/mounted.ts'
import { useFloating } from '../composables/floating.ts'
import type { Placement } from '../composables/floating.ts'
import { useScopeAttrs } from '../composables/theme-scope.ts'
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
const themeAttrs = useScopeAttrs()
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
const focused = (event: FocusEvent) => focusShown(event) && show(true)
useDismiss(open, () => [anchor.value, tip.value], hide, { outside: false })

useDescription(anchor, id, open, () => !props.disabled)
watch(() => props.disabled, value => value && hide())

const mounted = useMounted()
</script>

<template>
  <span
    ref="anchor"
    v-bind="part('root')"
    @pointerenter="hover"
    @pointerleave="linger"
    @focusin="focused"
    @focusout="hide"
  >
    <slot />
    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="tooltip" :placement="side">
        <span v-show="open" :id="id" ref="tip" v-bind="{ ...themeAttrs, ...part('content') }" :class="part.styled('m-tooltip-content')" role="tooltip" :style="style" @pointerenter="stay" @pointerleave="linger">
          {{ text }}
        </span>
      </OverlayTransition>
    </Teleport>
  </span>
</template>
