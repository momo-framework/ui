<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { useFloating } from '../composables/floating.ts'
import type { Placement } from '../composables/floating.ts'
import { useTopLayer } from '../composables/top-layer.ts'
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
useTopLayer(() => tip.value, () => !part.unstyled.value && open.value)
const { style, placement: side } = useFloating(anchor, tip, open, () => ({ placement: props.placement, offset: 6 }))
const GRACE = 120
let timer: ReturnType<typeof setTimeout> | undefined

const show = (now = false) => {
  clearTimeout(timer)
  if (props.disabled) {
    return
  }
  timer = setTimeout(() => (open.value = true), now ? 0 : props.delay)
}
const hide = () => {
  clearTimeout(timer)
  open.value = false
}
const linger = () => {
  clearTimeout(timer)
  timer = setTimeout(hide, GRACE)
}
const stay = () => clearTimeout(timer)
const hover = (event: PointerEvent) => event.pointerType !== 'touch' && show()
const onKey = (event: KeyboardEvent) => event.key === 'Escape' && hide()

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

watch(open, (value) => {
  if (value) {
    document.addEventListener('keydown', onKey)
  }
  else {
    document.removeEventListener('keydown', onKey)
  }
})

onMounted(describe)
onBeforeUnmount(() => {
  clearTimeout(timer)
  document.removeEventListener('keydown', onKey)
})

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
