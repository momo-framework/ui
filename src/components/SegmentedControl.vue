<script setup lang="ts" generic="T extends string | number">
import type { FunctionalComponent } from 'vue'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { vRipple } from '../directives/ripple.ts'
import { inlineStep } from '../composables/direction.ts'
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'
import type { IconSource } from '../icons/types.ts'
import Glyph from './Glyph.vue'
import Tooltip from './Tooltip.vue'

export interface SegmentOption<V> {
  value: V
  label: string
  icon?: IconSource
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  options: SegmentOption<T>[]
  size?: ControlSize
  block?: boolean
  hideLabel?: boolean
  label?: string
  id?: string
  disabled?: boolean
  pt?: PassThrough<'root' | 'item' | 'icon' | 'label'>
  unstyled?: boolean
}>(), { size: undefined, disabled: undefined })

const Plain: FunctionalComponent = (_, { slots }) => slots.default?.()

const model = defineModel<T>({ required: true })
const ui = useDefaults('SegmentedControl', props, { size: 'md' as ControlSize }, inheritFieldSize())
const part = usePart('segmented', props)
const field = useField(props)

function onKey(event: KeyboardEvent) {
  const enabled = props.options.filter(o => !o.disabled)
  const at = enabled.findIndex(o => o.value === model.value)
  const vertical: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 }
  const step = inlineStep(event, event.currentTarget as Element) || vertical[event.key]
  const next = step === undefined ? undefined : enabled[(at + step + enabled.length) % enabled.length]
  if (!next) {
    return
  }
  event.preventDefault()
  model.value = next.value
  ;(event.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-value="${CSS.escape(String(next.value))}"]`)?.focus()
}
</script>

<template>
  <div
    :id="field.id.value"
    v-bind="part('root', { size: ui.size, block, disabled: field.disabled.value })"
    role="radiogroup"
    :aria-label="label"
    :aria-labelledby="label ? undefined : field.labelledBy.value"
    :aria-describedby="field.describedBy.value"
    @keydown="onKey"
  >
    <component
      :is="hideLabel ? Tooltip : Plain"
      v-for="option in options"
      :key="String(option.value)"
      v-bind="hideLabel ? { text: option.label, unstyled } : {}"
    >
      <button
        v-ripple
        v-bind="part('item', { checked: option.value === model, disabled: field.disabled.value || option.disabled })"
        type="button"
        role="radio"
        :data-value="String(option.value)"
        :aria-checked="option.value === model"
        :aria-label="hideLabel ? option.label : undefined"
        :tabindex="option.value === model ? 0 : -1"
        :disabled="field.disabled.value || option.disabled"
        @click="model = option.value"
      >
        <span v-if="option.icon" v-bind="part('icon')" aria-hidden="true"><Glyph :source="option.icon" /></span>
        <span v-if="!hideLabel" v-bind="part('label')">{{ option.label }}</span>
      </button>
    </component>
  </div>
</template>
