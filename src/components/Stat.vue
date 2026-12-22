<script setup lang="ts">
import { computed } from 'vue'
import { useConfig } from '../state/kit.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'
import Skeleton from './Skeleton.vue'

const props = withDefaults(defineProps<{
  label: string
  value: string | number
  delta?: number
  deltaLabel?: string
  invert?: boolean
  hint?: string
  format?: Intl.NumberFormatOptions
  loading?: boolean
  pt?: PassThrough<'root' | 'label' | 'value' | 'delta' | 'hint' | 'icon'>
  unstyled?: boolean
}>(), {})

defineSlots<{ icon?: () => unknown }>()

const part = usePart('stat', props)
const config = useConfig()

const trend = computed(() => {
  if (props.delta === undefined || props.delta === 0) {
    return 'flat'
  }
  return props.delta > 0 ? 'up' : 'down'
})

const tone = computed(() => {
  if (trend.value === 'flat') {
    return 'neutral'
  }
  return (trend.value === 'up') !== props.invert ? 'positive' : 'negative'
})

const shown = computed(() => (typeof props.value === 'number' ? new Intl.NumberFormat(config.i18n.locale.value, props.format).format(props.value) : props.value))
const change = computed(() => props.deltaLabel ?? new Intl.NumberFormat(config.i18n.locale.value, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 2 }).format(Number(props.delta) / 100))
</script>

<template>
  <div v-bind="part('root', { trend, loading })" :aria-busy="loading || undefined">
    <div v-if="$slots.icon" v-bind="part('icon')" aria-hidden="true"><slot name="icon" /></div>
    <dl>
      <dt v-bind="part('label')">{{ label }}</dt>
      <dd v-if="hint && !loading" v-bind="part('hint')">{{ hint }}</dd>
      <dd v-bind="part('value')">
        <Skeleton v-if="loading" width="4em" height="1lh" :unstyled="unstyled" />
        <template v-else>{{ shown }}</template>
      </dd>
      <dd v-if="delta !== undefined && !loading" v-bind="part('delta', { tone, trend })" :data-tone="tone">
        <Icon v-if="trend !== 'flat'" :name="trend === 'up' ? ICON.trendingUp : ICON.trendingDown" />
        <span>{{ change }}</span>
      </dd>
    </dl>
  </div>
</template>
