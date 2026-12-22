<script setup lang="ts">
import { computed, resolveComponent, watchEffect } from 'vue'
import type { Component } from 'vue'
import { useConfig } from '../state/kit.ts'
import { loadRemoteIcon, lookupIcon, reportBareIconName, reportMissingIcon } from '../icons/registry.ts'
import { isIconData, normalizeIcon, parseIconName } from '../icons/resolve.ts'
import type { IconData, IconProp } from '../icons/types.ts'

const props = defineProps<{
  name: IconProp
  label?: string
  spin?: boolean
}>()

const config = useConfig()

const bridge = ((): Component | null => {
  if (!config.icons.bridge) {
    return null
  }
  const found = resolveComponent(config.icons.bridge)
  return typeof found === 'string' ? null : found
})()

const parsed = computed(() => (typeof props.name === 'string' ? parseIconName(props.name) : null))

const local = computed<IconData | null>(() => {
  if (isIconData(props.name)) {
    return normalizeIcon(props.name)
  }
  return parsed.value ? lookupIcon(...parsed.value, config.icons.store) : null
})

const bridged = computed(() => bridge !== null && parsed.value !== null && local.value === null)

const remote = computed(() => {
  if (local.value || bridged.value || !parsed.value || !config.icons.fallbackToApi || typeof document === 'undefined') {
    return null
  }
  return loadRemoteIcon(config.icons.apiEndpoint, ...parsed.value)
})

const glyph = computed(() => local.value ?? remote.value?.value ?? null)

watchEffect(() => {
  if (typeof props.name === 'string' && !parsed.value) {
    reportBareIconName(props.name)
  }
  if (parsed.value && !local.value && !bridged.value && !config.icons.fallbackToApi) {
    reportMissingIcon(...parsed.value)
  }
})

const a11y = computed(() => (props.label
  ? { 'role': 'img', 'aria-label': props.label }
  : { 'aria-hidden': 'true' as const }))
</script>

<template>
  <component
    :is="bridge!"
    v-if="bridged"
    class="m-icon"
    :name="name"
    mode="svg"
    :data-spin="spin ? '' : undefined"
    v-bind="a11y"
  />
  <svg
    v-else-if="glyph"
    class="m-icon"
    xmlns="http://www.w3.org/2000/svg"
    :viewBox="glyph.viewBox"
    width="1em"
    height="1em"
    focusable="false"
    :data-spin="spin ? '' : undefined"
    v-bind="a11y"
    :innerHTML="glyph.body"
  />
  <span
    v-else
    class="m-icon"
    :data-spin="spin ? '' : undefined"
    v-bind="a11y"
  />
</template>
