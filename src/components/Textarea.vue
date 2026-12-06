<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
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
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { rows: 3, maxRows: 12, size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<string | null>()
const part = usePart('textarea', props)
const field = useField(props)
const ui = useDefaults('Textarea', props, { size: 'md' as ControlSize }, inheritFieldSize())
const area = ref<HTMLTextAreaElement>()

async function fit() {
  await nextTick()
  const el = area.value
  if (!props.autosize || !el) {
    return
  }
  const line = Number.parseFloat(getComputedStyle(el).lineHeight) || 20
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, line * props.maxRows + (el.offsetHeight - el.clientHeight))}px`
}

let resized: ResizeObserver | undefined

watch(model, fit)
onMounted(() => {
  void fit()
  const el = area.value as HTMLTextAreaElement
  if (props.autosize) {
    let width = el.clientWidth
    resized = new ResizeObserver(() => {
      if (el.clientWidth !== width) {
        width = el.clientWidth
        void fit()
      }
    })
    resized.observe(el)
  }
})
onBeforeUnmount(() => resized?.disconnect())

defineExpose({ focus: () => area.value?.focus() })
</script>

<template>
  <textarea
    :id="field.id.value"
    ref="area"
    v-model="model"
    v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value, autosize }, $attrs)"
    :rows="rows"
    :disabled="field.disabled.value"
    :readonly="readonly"
    :required="field.required.value"
    :aria-invalid="field.invalid.value ? 'true' : undefined"
    :aria-describedby="field.describedBy.value"
  />
</template>
