<script setup lang="ts">
import { computed } from 'vue'
import { useT } from '../config.ts'
import { useDefaults } from '../composables/defaults.ts'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'

const props = withDefaults(defineProps<{
  length?: number
  type?: 'numeric' | 'alphanumeric'
  mask?: boolean
  size?: ControlSize
  label?: string
  id?: string
  invalid?: boolean
  disabled?: boolean
  pt?: PassThrough<'root' | 'cell'>
  unstyled?: boolean
}>(), { length: 6, type: 'numeric', size: undefined, invalid: undefined, disabled: undefined })

const model = defineModel<string>({ default: '' })
const emit = defineEmits<{ complete: [value: string] }>()

const ui = useDefaults('PinInput', props, { size: 'md' as ControlSize }, inheritFieldSize())
const part = usePart('pin-input', props)
const field = useField(props)
const t = useT()
const cells: HTMLInputElement[] = []
const keep = (index: number) => (el: unknown) => {
  if (el instanceof HTMLInputElement) {
    cells[index] = el
  }
}
const allowed = computed(() => (props.type === 'numeric' ? /[^0-9]/g : /[^0-9a-z]/gi))
const chars = computed(() => Array.from({ length: props.length }, (_, i) => model.value[i] ?? ''))

function write(from: number, text: string) {
  const start = Math.min(from, model.value.length)
  const clean = text.replace(allowed.value, '')
  if (clean === '') {
    return
  }
  const before = model.value
  const next = [...model.value]
  next.splice(start, clean.length, ...clean)
  const value = next.join('').slice(0, props.length)
  model.value = value
  cells[Math.min(start + clean.length, props.length - 1)]?.focus()
  if (value.length === props.length && value !== before) {
    emit('complete', value)
  }
}

function onInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement
  const value = input.value
  const caret = input.selectionStart as number
  input.value = String(chars.value[index])
  if (value === '') {
    model.value = [...model.value].filter((_, at) => at !== index).join('')
    return
  }
  const had = chars.value[index] as string
  if (had === '' || value.length > 2) {
    write(index, value)
    return
  }
  write(index, value.slice(Math.max(0, caret - 1), Math.max(1, caret)))
}

function onPaste(index: number, event: ClipboardEvent) {
  event.preventDefault()
  write(index, event.clipboardData?.getData('text') ?? '')
}

function onKey(index: number, event: KeyboardEvent) {
  const moves: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: props.length - 1 }
  if (event.key === 'Backspace' && !chars.value[index] && index > 0) {
    event.preventDefault()
    model.value = model.value.slice(0, index - 1)
    cells[index - 1]?.focus()
    return
  }
  const to = moves[event.key]
  const cell = to === undefined ? undefined : cells[to]
  if (cell) {
    event.preventDefault()
    cell.focus()
  }
}
</script>

<template>
  <div
    :id="field.id.value"
    v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value })"
    role="group"
    dir="ltr"
    :aria-label="label"
    :aria-labelledby="label ? undefined : field.labelledBy.value"
    :aria-describedby="field.describedBy.value"
  >
    <input
      v-for="(char, index) in chars"
      :key="index"
      :ref="keep(index)"
      v-bind="part('cell', { filled: char !== '' })"
      :value="char"
      :type="mask ? 'password' : 'text'"
      :inputmode="type === 'numeric' ? 'numeric' : 'text'"
      :autocomplete="index === 0 ? 'one-time-code' : 'off'"
      :aria-label="t('pin_digit', { index: index + 1, count: length })"
      :aria-invalid="field.invalid.value ? 'true' : undefined"
      :disabled="field.disabled.value"
      @input="onInput(index, $event)"
      @paste="onPaste(index, $event)"
      @keydown="onKey(index, $event)"
      @focus="($event.target as HTMLInputElement).select()"
    />
  </div>
</template>
