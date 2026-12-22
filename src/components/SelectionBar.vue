<script setup lang="ts">
import { motionTransition } from '@momo-framework/motion'
import { computed, ref, watch } from 'vue'
import { useConfig, useT } from '../state/kit.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Button from './Button.vue'

const props = withDefaults(defineProps<{
  count: number
  total?: number
  clearable?: boolean
  pt?: PassThrough<'root' | 'body' | 'count' | 'all' | 'actions'>
  unstyled?: boolean
}>(), { clearable: true })

const emit = defineEmits<{ clear: [], all: [] }>()

defineSlots<{
  default?: (props: { count: number }) => unknown
}>()

const part = usePart('selection-bar', props)
const config = useConfig()
const transition = computed(() => (config.motion === false || part.unstyled.value ? { css: false } : motionTransition('expand')))
const t = useT()

const lastCount = ref(props.count)
watch(() => props.count, (count) => {
  if (count > 0) {
    lastCount.value = count
  }
})

const summary = computed(() => t('selected', { count: lastCount.value }))
</script>

<template>
  <Transition v-bind="transition">
    <div v-if="count > 0" v-bind="part('root')" role="toolbar" :aria-label="summary">
      <div v-bind="part('body')">
        <span v-bind="part('count')" aria-live="polite">{{ summary }}</span>
        <Button v-if="total !== undefined && lastCount < total" v-bind="part('all')" variant="link" size="sm" :unstyled="unstyled" @click="emit('all')">{{ t('select_everything', { total }) }}</Button>
        <div v-if="$slots.default" v-bind="part('actions')"><slot :count="lastCount" /></div>
        <Button
          v-if="clearable"
          variant="ghost"
          tone="neutral"
          size="sm"
          :unstyled="unstyled"
          @click="emit('clear')"
        >
          {{ t('clear_selection') }}
        </Button>
      </div>
    </div>
  </Transition>
</template>
