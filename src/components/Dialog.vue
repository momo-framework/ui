<script setup lang="ts">
import { computed, ref, useId, watchEffect } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { useT } from '../config.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { useModalOrder } from '../composables/layers.ts'
import { focusable, useFocusTrap } from '../composables/focus.ts'
import { useScrollLock } from '../composables/scroll-lock.ts'
import { useInertOutside } from '../composables/inert.ts'
import { warnOnce } from '../composables/warn-once.ts'
import { useScopeAttrs } from '../composables/theme-scope.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import OverlayTransition from './OverlayTransition.vue'
import ScrollBars from './ScrollBars.vue'
import SystemGlyph from './SystemGlyph.vue'
import { useTopLayer } from '../composables/top-layer.ts'

const props = withDefaults(defineProps<{
  title?: string
  description?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  position?: 'center' | 'end' | 'start' | 'right' | 'left'
  dismissible?: boolean
  closable?: boolean
  role?: 'dialog' | 'alertdialog'
  pt?: PassThrough<'root' | 'backdrop' | 'panel' | 'header' | 'title' | 'description' | 'close' | 'body' | 'footer'>
  unstyled?: boolean
}>(), { size: 'md', position: 'center', dismissible: true, closable: true, role: 'dialog' })

defineOptions({ inheritAttrs: false })

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{ close: [reason: 'escape' | 'outside' | 'button'] }>()

defineSlots<{
  default?: () => unknown
  header?: () => unknown
  footer?: (props: { close: () => void }) => unknown
}>()

const LOGICAL = { left: 'start', right: 'end' } as const

watchEffect(() => {
  if (props.position === 'left' || props.position === 'right') {
    warnOnce(`dialog-position-${props.position}`, `Dialog position "${props.position}" is deprecated and goes away in 1.0: use "${LOGICAL[props.position]}", which follows the reading direction.`)
  }
})

const part = usePart('dialog', props)
const themeAttrs = useScopeAttrs()
const t = useT()
const id = useId()
const panel = ref<HTMLElement>()
const layer = ref<HTMLElement>()
const scrolled = ref(false)
useTopLayer(() => layer.value, () => !part.unstyled.value)
const mounted = useMounted()
const visible = computed(() => open.value && mounted.value)

function close(reason: 'escape' | 'outside' | 'button') {
  open.value = false
  emit('close', reason)
}

useDismiss(visible, () => [panel.value], reason => props.dismissible && close(reason))
useInertOutside(visible, () => layer.value)
useFocusTrap(panel, visible, () => {
  const root = panel.value
  const region = (name: string) => root?.querySelector<HTMLElement>(`[data-scope='dialog'][data-part='${name}']`)
  for (const name of ['body', 'footer']) {
    const area = region(name)
    const target = area && (area.querySelector<HTMLElement>('[autofocus]') ?? focusable(area)[0])
    if (target) {
      return target
    }
  }
  return undefined
})
useScrollLock(visible)
const order = useModalOrder(visible)
</script>

<template>
  <Teleport to="body" :disabled="!mounted">
    <OverlayTransition :kind="position === 'center' ? 'dialog' : 'sheet'" :position="position">
      <div v-if="open" ref="layer" v-bind="{ ...themeAttrs, ...part('root', { size, position }, $attrs) }" :style="{ '--_order': order }">
        <div v-bind="part('backdrop')" aria-hidden="true" />
        <div
          ref="panel"
          v-bind="part('panel')"
          :role="role"
          aria-modal="true"
          :aria-labelledby="title || $slots.header ? `${id}-title` : undefined"
          :aria-describedby="description ? `${id}-description` : undefined"
          tabindex="-1"
        >
          <div v-if="title || $slots.header || closable" v-bind="part('header', { scrolled })">
            <div>
              <div v-if="$slots.header" :id="`${id}-title`"><slot name="header" /></div>
              <h2 v-else-if="title" :id="`${id}-title`" v-bind="part('title')">{{ title }}</h2>
              <p v-if="description" :id="`${id}-description`" v-bind="part('description')">{{ description }}</p>
            </div>
            <button v-if="closable" v-bind="part('close')" type="button" :aria-label="t('close')" @click="close('button')">
              <SystemGlyph name="close" />
            </button>
          </div>
          <div v-bind="part('body')" @scroll.passive="scrolled = ($event.target as HTMLElement).scrollTop > 0"><slot /><ScrollBars v-if="!part.unstyled.value" /></div>
          <div v-if="$slots.footer" v-bind="part('footer')">
            <slot name="footer" :close="() => close('button')" />
          </div>
        </div>
      </div>
    </OverlayTransition>
  </Teleport>
</template>
