<script setup lang="ts">
import { ref, watch } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { useT } from '../state/kit.ts'
import { useToast } from '../state/toast.ts'
import { useTopLayer } from '../composables/top-layer.ts'
import { keepReachable } from '../composables/inert.ts'
import { useScopeAttrs } from '../state/theme-scope.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Badge from './Badge.vue'
import Icon from './Icon.vue'
import OverlayTransition from './OverlayTransition.vue'
import Spinner from './Spinner.vue'
import SystemGlyph from './SystemGlyph.vue'

const props = withDefaults(defineProps<{
  placement?: 'top-end' | 'top-center' | 'bottom-end' | 'bottom-center'
  limit?: number
  pt?: PassThrough<'root' | 'toast' | 'icon' | 'title' | 'count' | 'description' | 'action' | 'close'>
  unstyled?: boolean
}>(), { placement: 'top-center', limit: 3 })

defineOptions({ inheritAttrs: false })

const part = usePart('toast', props)
const themeAttrs = useScopeAttrs()
const t = useT()
const { toasts, shown, dismiss, hold, release, showAtMost } = useToast()
watch(() => props.limit, showAtMost, { immediate: true })
const viewport = ref<HTMLElement>()
watch(viewport, (el, _, cleanup) => el && cleanup(keepReachable(el)), { immediate: true })
useTopLayer(() => viewport.value, () => !part.unstyled.value && toasts.length)

const mounted = useMounted()
</script>

<template>
  <Teleport to="body" :disabled="!mounted">
    <ol ref="viewport" v-bind="{ ...themeAttrs, ...part('root', { placement }, $attrs) }" :aria-label="t('notifications')" aria-live="polite" aria-relevant="additions text">
      <OverlayTransition kind="toast" group :placement="placement">
        <li
          v-for="toast in shown"
          :key="toast.id"
          v-bind="part('toast', { tone: toast.tone })"
          :role="toast.tone === 'negative' ? 'alert' : undefined"
          @pointerenter="hold(toast.id, 'pointer')"
          @pointerleave="release(toast.id, 'pointer')"
          @focusin="hold(toast.id, 'focus')"
          @focusout="release(toast.id, 'focus')"
        >
          <Spinner v-if="toast.pending" v-bind="part('icon')" size="sm" decorative :unstyled="part.unstyled.value" />
          <span v-else-if="toast.tone !== 'neutral'" v-bind="part('icon')" aria-hidden="true">
            <Icon :name="toast.tone === 'negative' || toast.tone === 'warning' ? ICON.triangleAlert : toast.tone === 'positive' ? ICON.circleCheck : ICON.info" />
          </span>
          <div>
            <p v-bind="part('title')">
              <span>{{ toast.title }}</span>
              <Badge v-if="toast.count > 1" v-bind="part('count')" :tone="toast.tone" :unstyled="part.unstyled.value">×{{ toast.count }}</Badge>
            </p>
            <p v-if="toast.description" v-bind="part('description')">{{ toast.description }}</p>
          </div>
          <button v-if="toast.action" v-bind="part('action')" type="button" @click="toast.action.onClick(); dismiss(toast.id)">
            {{ toast.action.label }}
          </button>
          <button v-bind="part('close')" type="button" :aria-label="t('dismiss')" @click="dismiss(toast.id)">
            <SystemGlyph name="close" />
          </button>
        </li>
      </OverlayTransition>
    </ol>
  </Teleport>
</template>
