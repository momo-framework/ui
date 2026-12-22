<script setup lang="ts" generic="V extends string | number">
import { useEnterMotion } from '../motion/enter.ts'
import { computed, useId } from 'vue'
import { vRipple } from '../directives/ripple.ts'
import { inlineStep } from '../composables/direction.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

export interface TabItem<T> {
  value: T
  label: string
  count?: number
  disabled?: boolean
}

const props = defineProps<{
  items: TabItem<V>[]
  label?: string
  pt?: PassThrough<'root' | 'list' | 'tab' | 'count' | 'panel'>
  unstyled?: boolean
}>()

const model = defineModel<V>({ required: true })

defineSlots<{
  default?: (props: { value: V }) => unknown
}>()

const part = usePart('tabs', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const id = useId()
const tabId = (index: number) => `${id}-tab-${index}`
const selectedIndex = computed(() => props.items.findIndex(tab => tab.value === model.value))
const entry = computed(() => {
  const selected = props.items[selectedIndex.value]
  return selected && !selected.disabled ? selectedIndex.value : props.items.findIndex(tab => !tab.disabled)
})

function onKey(event: KeyboardEvent) {
  const enabled = props.items.filter(t => !t.disabled)
  const at = enabled.findIndex(t => t.value === model.value)
  const step = inlineStep(event, event.currentTarget as Element)
  const edges: Record<string, number> = { Home: 0, End: enabled.length - 1 }
  const index = step === 0 ? edges[event.key] : (at + step + enabled.length) % enabled.length
  const tab = index === undefined ? undefined : enabled[index]
  if (tab) {
    event.preventDefault()
    model.value = tab.value
    ;(event.currentTarget as HTMLElement).querySelector<HTMLElement>(`#${CSS.escape(tabId(props.items.indexOf(tab)))}`)?.focus()
  }
}
</script>

<template>
  <div v-bind="part('root')">
    <div v-bind="part('list')" role="tablist" :aria-label="label" @keydown="onKey">
      <button
        v-for="(tab, index) in items"
        :id="tabId(index)"
        :key="String(tab.value)"
        v-bind="part('tab', { selected: tab.value === model, disabled: tab.disabled })"
        v-ripple
        type="button"
        role="tab"
        :aria-selected="tab.value === model"
        :aria-controls="$slots.default ? `${id}-panel` : undefined"
        :tabindex="index === entry ? 0 : -1"
        :disabled="tab.disabled"
        @click="model = tab.value"
      >
        {{ tab.label }}
        <span v-if="tab.count !== undefined" v-bind="part('count')">{{ tab.count }}</span>
      </button>
    </div>
    <div v-if="$slots.default" :id="`${id}-panel`" v-enter="{ preset: 'fade', replay: model }" v-bind="part('panel')" role="tabpanel" :aria-labelledby="selectedIndex < 0 ? undefined : tabId(selectedIndex)" tabindex="0">
      <slot :value="model" />
    </div>
  </div>
</template>
