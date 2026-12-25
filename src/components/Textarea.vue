<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue'
import { inheritFieldSize, useField } from '../state/field.ts'
import { useDefaults } from '../state/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  rows?: number
  autosize?: boolean
  maxRows?: number
  id?: string
  size?: ControlSize
  invalid?: boolean
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'group' | 'action'>
  unstyled?: boolean
}>(), { rows: 3, maxRows: 12, size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<string | null>()
const part = usePart('textarea', props)
const field = useField(props)
const ui = useDefaults('Textarea', props, { size: 'md' as ControlSize }, inheritFieldSize())
const area = ref<HTMLTextAreaElement>()
const attrs = useAttrs()
const slots = defineSlots<{ action?: () => unknown }>()
const grouped = computed(() => !!slots.action)
const own = computed(() => (grouped.value ? { ...attrs, class: undefined, style: undefined } : attrs))

function giveRoomToBar(el: HTMLTextAreaElement) {
  const { borderInlineStartWidth, borderInlineEndWidth } = getComputedStyle(el)
  const borders = (Number.parseFloat(borderInlineStartWidth) || 0) + (Number.parseFloat(borderInlineEndWidth) || 0)
  el.style.setProperty('--_bar', `${Math.max(0, Math.round(el.offsetWidth - el.clientWidth - borders))}px`)
}

async function fit() {
  await nextTick()
  const el = area.value
  if (!el) {
    return
  }
  if (props.autosize) {
    const line = Number.parseFloat(getComputedStyle(el).lineHeight) || 20
    el.style.height = 'auto'
    giveRoomToBar(el)
    el.style.height = `${Math.min(el.scrollHeight, line * props.maxRows + (el.offsetHeight - el.clientHeight))}px`
  }
  giveRoomToBar(el)
}

let resized: ResizeObserver | undefined

watch(model, fit)
onMounted(() => {
  void fit()
  if (typeof ResizeObserver === 'undefined') {
    return
  }
  const el = area.value as HTMLTextAreaElement
  let width = el.offsetWidth
  resized = new ResizeObserver(() => {
    if (el.offsetWidth === width) {
      giveRoomToBar(el)
      return
    }
    width = el.offsetWidth
    void fit()
  })
  resized.observe(el, { box: 'border-box' })
})
onBeforeUnmount(() => resized?.disconnect())

defineExpose({ focus: () => area.value?.focus() })
</script>

<template>
  <div
    v-if="grouped"
    v-bind="part('group', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value })"
    :class="[part.styled('m-textarea-group'), $attrs.class]"
    :style="$attrs.style as string"
  >
    <textarea
      :id="field.id.value"
      ref="area"
      v-model="model"
      v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value, autosize }, own)"
      :rows="rows"
      :disabled="field.disabled.value"
      :readonly="readonly"
      :required="field.required.value"
      :aria-invalid="field.invalid.value ? 'true' : undefined"
      :aria-describedby="field.describedBy.value"
    />
    <span v-bind="part('action')"><slot name="action" /></span>
  </div>
  <textarea
    v-else
    :id="field.id.value"
    ref="area"
    v-model="model"
    v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value, autosize }, own)"
    :rows="rows"
    :disabled="field.disabled.value"
    :readonly="readonly"
    :required="field.required.value"
    :aria-invalid="field.invalid.value ? 'true' : undefined"
    :aria-describedby="field.describedBy.value"
  />
</template>
