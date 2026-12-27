<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { useFloating } from '../composables/floating.ts'
import type { Placement } from '../composables/floating.ts'
import { focusable } from '../composables/focus.ts'
import { useScopeAttrs } from '../state/theme-scope.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import OverlayTransition from './OverlayTransition.vue'

const props = withDefaults(defineProps<{
  placement?: Placement
  title?: string
  width?: string
  sheet?: boolean
  pt?: PassThrough<'root' | 'popup' | 'title' | 'body'>
  unstyled?: boolean
}>(), { placement: 'bottom-start' })

const open = defineModel<boolean>('open', { default: false })

defineSlots<{
  trigger: (props: { open: boolean, props: Record<string, unknown> }) => unknown
  default?: (props: { close: () => void }) => unknown
}>()

const part = usePart('popover', props)
const themeAttrs = useScopeAttrs()
const id = useId()
const root = ref<HTMLElement>()
const popup = ref<HTMLElement>()
const { style, placement: side } = useFloating(root, popup, open, () => ({ topLayer: !part.unstyled.value, placement: props.placement, offset: 6 }))

function close(refocus = true) {
  open.value = false
  if (refocus) {
    root.value?.querySelector<HTMLElement>('[aria-haspopup]')?.focus({ preventScroll: true })
  }
}

useDismiss(open, () => [root.value, popup.value], (reason) => {
  if (reason === 'outside' && popup.value && getComputedStyle(popup.value).getPropertyValue('--_sheet')) {
    swallowClick(popup.value.ownerDocument)
  }
  close(reason === 'escape')
})

function swallowClick(doc: Document) {
  const swallow = (event: Event) => {
    event.preventDefault()
    event.stopPropagation()
  }
  const stop = () => setTimeout(() => {
    doc.removeEventListener('click', swallow, true)
    doc.removeEventListener('pointerup', stop, true)
    doc.removeEventListener('pointercancel', stop, true)
  })
  doc.addEventListener('click', swallow, true)
  doc.addEventListener('pointerup', stop, true)
  doc.addEventListener('pointercancel', stop, true)
}

watch(popup, (box) => {
  if (box) {
    ;(box.querySelector<HTMLElement>('[autofocus]') ?? focusable(box)[0] ?? box).focus()
  }
}, { flush: 'post' })

const triggerProps = computed(() => ({
  'aria-haspopup': 'dialog',
  'aria-expanded': open.value,
  'aria-controls': open.value ? id : undefined,
  'onClick': () => (open.value ? close() : (open.value = true)),
}))

const mounted = useMounted()
</script>

<template>
  <span ref="root" v-bind="part('root', { open })">
    <slot name="trigger" :open="open" :props="triggerProps" />
    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="popover" :placement="side">
        <div
          v-if="open"
          :id="id"
          ref="popup"
          v-bind="{ ...themeAttrs, ...part('popup', { sheet }) }"
          :class="part.styled('m-popover-popup')"
          role="dialog"
          :aria-labelledby="title ? `${id}-title` : undefined"
          tabindex="-1"
          :style="{ ...style, width }"
        >
          <p v-if="title" :id="`${id}-title`" v-bind="part('title')">{{ title }}</p>
          <div v-bind="part('body')"><slot :close="() => close()" /></div>
        </div>
      </OverlayTransition>
    </Teleport>
  </span>
</template>
