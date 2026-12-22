<script setup lang="ts">
import { useT } from '../state/kit.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

export interface Description {
  key: string
  label: string
  value?: string | number | null
  wide?: boolean
  ltr?: boolean
}

const props = withDefaults(defineProps<{
  items: Description[]
  columns?: 1 | 2 | 3
  layout?: 'stacked' | 'inline'
  pt?: PassThrough<'root' | 'item' | 'label' | 'value' | 'empty'>
  unstyled?: boolean
}>(), { columns: 2, layout: 'stacked' })

defineSlots<{
  [key: `value-${string}`]: (props: { item: Description }) => unknown
}>()

const part = usePart('description-list', props)
const t = useT()
</script>

<template>
  <dl v-bind="part('root', { columns, layout })">
    <div v-for="item in items" :key="item.key" v-bind="part('item', { wide: item.wide })">
      <dt v-bind="part('label')">{{ item.label }}</dt>
      <dd v-bind="part('value')" :dir="item.ltr ? 'ltr' : undefined">
        <slot :name="`value-${item.key}`" :item="item">
          <template v-if="item.value !== null && item.value !== undefined && item.value !== ''">{{ item.value }}</template>
          <span v-else v-bind="part('empty')">{{ t('not_set') }}</span>
        </slot>
      </dd>
    </div>
  </dl>
</template>
