<script setup lang="ts">
import { computed } from 'vue'
import { encode } from 'uqr'
import { useT } from '../config.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  value: string
  label?: string
  correction?: 'L' | 'M' | 'Q' | 'H'
  margin?: number
  pt?: PassThrough<'root' | 'background' | 'modules'>
  unstyled?: boolean
}>(), { correction: 'M', margin: 4 })

const part = usePart('qr-code', props)
const t = useT()

const matrix = computed(() => encode(props.value, { ecc: props.correction, border: props.margin }))

const modules = computed(() => matrix.value.data
  .flatMap((row, y) => runsOf(row).map(([x, length]) => `M${x} ${y}h${length}v1h-${length}z`))
  .join(''))

function runsOf(row: boolean[]): [number, number][] {
  const runs: [number, number][] = []
  let start = -1
  row.forEach((dark, x) => {
    if (dark && start < 0) {
      start = x
    }
    if (!dark && start >= 0) {
      runs.push([start, x - start])
      start = -1
    }
  })
  if (start >= 0) {
    runs.push([start, row.length - start])
  }
  return runs
}
</script>

<template>
  <svg
    v-bind="part('root', { correction })"
    :viewBox="`0 0 ${matrix.size} ${matrix.size}`"
    role="img"
    :aria-label="label ?? t('qr_code')"
    shape-rendering="crispEdges"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect v-bind="part('background')" :width="matrix.size" :height="matrix.size" />
    <path v-bind="part('modules')" :d="modules" />
  </svg>
</template>
