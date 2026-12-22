<script setup lang="ts">
import { computed } from 'vue'
import { useT } from '../config.ts'
import type { Tone } from '../composables/toast.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  value?: number | null
  max?: number
  tone?: Tone
  size?: 'sm' | 'md'
  label?: string
  showValue?: boolean
  pt?: PassThrough<'root' | 'header' | 'label' | 'value' | 'track' | 'bar'>
  unstyled?: boolean
}>(), { value: null, max: 100, tone: 'primary', size: 'md' })

const part = usePart('progress', props)
const t = useT()
const top = computed(() => (Number.isFinite(props.max) && props.max > 0 ? props.max : 0))
const indeterminate = computed(() => props.value === null || props.value === undefined || !Number.isFinite(props.value))
const clamped = computed(() => Math.min(Math.max(Number(props.value), 0), top.value))
const percent = computed(() => (top.value > 0 ? Math.round(clamped.value / top.value * 100) : 0))
</script>

<template>
  <div v-bind="part('root', { tone, size, indeterminate })">
    <div v-if="label || showValue" v-bind="part('header')">
      <span v-if="label" v-bind="part('label')">{{ label }}</span>
      <span v-if="showValue && !indeterminate" v-bind="part('value')">{{ percent }}%</span>
    </div>
    <div
      v-bind="part('track')"
      role="progressbar"
      :aria-label="label ?? t('progress')"
      aria-valuemin="0"
      :aria-valuemax="top"
      :aria-valuenow="indeterminate ? undefined : clamped"
    >
      <span v-bind="part('bar')" :style="indeterminate ? undefined : { width: `${percent}%` }" />
    </div>
  </div>
</template>
