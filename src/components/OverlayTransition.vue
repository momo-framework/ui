<script setup lang="ts">
import { useMotionSettings } from '@momo-framework/motion'
import { computed } from 'vue'
import { useConfig } from '../config.ts'
import { overlayEnter, overlayLeave } from '../motion/overlays.ts'
import type { OverlayContext, OverlayKind } from '../motion/overlays.ts'
import { warnOnce } from '../composables/warn-once.ts'

const props = defineProps<{
  kind: OverlayKind
  placement?: string
  position?: string
  group?: boolean
}>()

defineSlots<{ default?: () => unknown }>()

const config = useConfig()
const settings = useMotionSettings()

function settle(run: () => Promise<unknown>, done: () => void, phase: 'enter' | 'leave'): void {
  let finished = false
  const finish = () => {
    if (!finished) {
      finished = true
      done()
    }
  }
  const failed = (error: unknown) => warnOnce(`overlay-${props.kind}-${phase}`, `[Momo] OverlayTransition: the ${phase} of "${props.kind}" failed and was skipped. ${String(error)}`)
  try {
    run().catch(failed).then(finish)
  }
  catch (error) {
    failed(error)
    finish()
  }
}

const hooks = computed(() => {
  const motion = config.motion
  if (motion === false) {
    return { css: false }
  }
  const context: OverlayContext = { kind: props.kind, placement: props.placement, position: props.position }
  return {
    css: false,
    onEnter: (element: Element, done: () => void) => settle(() => overlayEnter(element, context, motion, settings), done, 'enter'),
    onLeave: (element: Element, done: () => void) => settle(() => overlayLeave(element, context, motion, settings), done, 'leave'),
  }
})
</script>

<template>
  <TransitionGroup v-if="group" v-bind="hooks"><slot /></TransitionGroup>
  <Transition v-else v-bind="hooks"><slot /></Transition>
</template>
