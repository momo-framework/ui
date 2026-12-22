<script setup lang="ts">
import { useT } from '../state/kit.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'
import VisuallyHidden from './VisuallyHidden.vue'
import SystemGlyph from './SystemGlyph.vue'

export interface StepItem {
  title: string
  description?: string
  disabled?: boolean
  invalid?: boolean
}

const props = withDefaults(defineProps<{
  steps: StepItem[]
  orientation?: 'horizontal' | 'vertical'
  linear?: boolean
  label?: string
  pt?: PassThrough<'root' | 'item' | 'trigger' | 'marker' | 'title' | 'description' | 'separator'>
  unstyled?: boolean
}>(), { orientation: 'horizontal', linear: true })

const model = defineModel<number>({ default: 0 })

const part = usePart('stepper', props)
const t = useT()

function status(index: number): 'complete' | 'current' | 'upcoming' {
  if (index < model.value) {
    return 'complete'
  }
  return index === model.value ? 'current' : 'upcoming'
}

function reachable(index: number, step: StepItem): boolean {
  return !step.disabled && (!props.linear || index <= model.value)
}
</script>

<template>
  <nav v-bind="part('root', { orientation })" :aria-label="label ?? t('steps')">
    <ol>
      <li v-for="(step, index) in steps" :key="index" v-bind="part('item', { status: status(index), invalid: step.invalid })">
        <button
          v-bind="part('trigger', { status: status(index) })"
          type="button"
          :disabled="!reachable(index, step)"
          :aria-current="index === model ? 'step' : undefined"
          @click="model = index"
        >
          <span v-bind="part('marker', { status: status(index), invalid: step.invalid })" aria-hidden="true">
            <Icon v-if="step.invalid" :name="ICON.triangleAlert" />
            <SystemGlyph v-else-if="status(index) === 'complete'" name="check" />
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span>
            <span v-bind="part('title')">{{ step.title }}</span>
            <span v-if="step.description" v-bind="part('description')">{{ step.description }}</span>
            <VisuallyHidden :unstyled="unstyled">{{ t(`step_${status(index)}`) }}</VisuallyHidden>
          </span>
        </button>
        <span v-if="index < steps.length - 1" v-bind="part('separator', { status: status(index) })" aria-hidden="true" />
      </li>
    </ol>
  </nav>
</template>
