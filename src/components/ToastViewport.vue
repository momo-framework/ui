<script setup lang="ts">
import { ref } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { useT } from '../config.ts'
import { useToast } from '../composables/toast.ts'
import { useTopLayer } from '../composables/top-layer.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import { ICON } from '../icons/lucide.ts'
import Icon from './Icon.vue'
import OverlayTransition from './OverlayTransition.vue'

const props = withDefaults(defineProps<{
  placement?: 'top-end' | 'top-center' | 'bottom-end' | 'bottom-center'
  pt?: PassThrough<'root' | 'toast' | 'icon' | 'title' | 'description' | 'action' | 'close'>
  unstyled?: boolean
}>(), { placement: 'top-center' })

const part = usePart('toast', props)
const t = useT()
const { toasts, dismiss, hold, release } = useToast()
const viewport = ref<HTMLElement>()
useTopLayer(() => viewport.value, () => !part.unstyled.value && toasts.length)

const mounted = useMounted()
</script>

<template>
  <Teleport to="body" :disabled="!mounted">
    <ol ref="viewport" v-bind="part('root', { placement })" :aria-label="t('notifications')" aria-live="polite" aria-relevant="additions">
      <OverlayTransition kind="toast" group :placement="placement">
        <li
          v-for="toast in toasts"
          :key="toast.id"
          v-bind="part('toast', { tone: toast.tone })"
          :role="toast.tone === 'negative' ? 'alert' : undefined"
          @pointerenter="hold(toast.id)"
          @pointerleave="release(toast.id)"
          @focusin="hold(toast.id)"
          @focusout="release(toast.id)"
        >
          <span v-if="toast.tone !== 'neutral'" v-bind="part('icon')" aria-hidden="true">
            <Icon :name="toast.tone === 'negative' || toast.tone === 'warning' ? ICON.triangleAlert : toast.tone === 'positive' ? ICON.circleCheck : ICON.info" />
          </span>
          <div>
            <p v-bind="part('title')">{{ toast.title }}</p>
            <p v-if="toast.description" v-bind="part('description')">{{ toast.description }}</p>
          </div>
          <button v-if="toast.action" v-bind="part('action')" type="button" @click="toast.action.onClick(); dismiss(toast.id)">
            {{ toast.action.label }}
          </button>
          <button v-bind="part('close')" type="button" :aria-label="t('dismiss')" @click="dismiss(toast.id)">
            <Icon :name="ICON.x" />
          </button>
        </li>
      </OverlayTransition>
    </ol>
  </Teleport>
</template>
