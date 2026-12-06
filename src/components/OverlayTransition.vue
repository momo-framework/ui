<script setup lang="ts">
import { computed } from 'vue'
import { useConfig } from '../config.ts'
import { overlayEnter, overlayLeave } from '../motion/overlays.ts'
import type { OverlayContext, OverlayKind } from '../motion/overlays.ts'

const props = defineProps<{
  kind: OverlayKind
  placement?: string
  position?: string
  group?: boolean
}>()

defineSlots<{ default?: () => unknown }>()

const config = useConfig()

const hooks = computed(() => {
  const motion = config.motion
  if (motion === false) {
    return { css: false }
  }
  const context: OverlayContext = { kind: props.kind, placement: props.placement, position: props.position }
  return {
    css: false,
    onEnter: (element: Element, done: () => void) => void overlayEnter(element, context, motion).catch(() => undefined).then(done),
    onLeave: (element: Element, done: () => void) => void overlayLeave(element, context, motion).catch(() => undefined).then(done),
  }
})
</script>

<template>
  <TransitionGroup v-if="group" v-bind="hooks"><slot /></TransitionGroup>
  <Transition v-else v-bind="hooks"><slot /></Transition>
</template>
