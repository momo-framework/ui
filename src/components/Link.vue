<script setup lang="ts">
import { computed, resolveDynamicComponent } from 'vue'
import { warnOnce } from '../composables/warn-once.ts'
import { useT } from '../config.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'
import VisuallyHidden from './VisuallyHidden.vue'

const props = withDefaults(defineProps<{
  to?: string | Record<string, unknown>
  href?: string
  external?: boolean
  tone?: 'primary' | 'neutral' | 'negative'
  underline?: 'always' | 'hover' | 'none'
  disabled?: boolean
  pt?: PassThrough<'root' | 'icon'>
  unstyled?: boolean
}>(), { external: undefined, tone: 'primary', underline: 'hover' })

defineSlots<{
  default?: () => unknown
}>()

const part = usePart('link', props)
const t = useT()

const routerLink = computed(() => {
  const found = resolveDynamicComponent('RouterLink')
  return typeof found === 'string' ? null : found
})
const target = computed(() => props.href ?? (typeof props.to === 'string' ? props.to : undefined))
const outside = computed(() => props.external ?? /^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(target.value ?? ''))
const routed = computed(() => Boolean(props.to) && !props.href && !outside.value && routerLink.value !== null)
const lost = computed(() => !props.href && typeof props.to === 'object' && props.to !== null && routerLink.value === null)
const tag = computed(() => (props.disabled || lost.value ? 'span' : routed.value ? routerLink.value : 'a'))
const attrs = computed(() => {
  if (props.disabled || lost.value) {
    if (lost.value) {
      warnOnce('link-route', '[Momo] MLink got a route object in `to` without vue-router. Pass `href` or install the router; the link is shown as text.')
    }
    return { 'role': 'link', 'aria-disabled': 'true' }
  }
  if (routed.value) {
    return { to: props.to }
  }
  return {
    href: target.value,
    target: outside.value ? '_blank' : undefined,
    rel: outside.value ? 'noopener noreferrer' : undefined,
  }
})
</script>

<template>
  <component :is="tag" v-bind="{ ...part('root', { tone, underline, disabled }), ...attrs }">
    <slot />
    <template v-if="outside && !disabled">
      <Icon v-bind="part('icon')" :name="ICON.externalLink" />
      <VisuallyHidden :unstyled="unstyled">{{ t('opens_new_tab') }}</VisuallyHidden>
    </template>
  </component>
</template>
