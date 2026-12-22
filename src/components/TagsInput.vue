<script setup lang="ts">
import { computed, ref } from 'vue'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { useT } from '../config.ts'
import { composing } from '../composables/keys.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Tag from './Tag.vue'

const props = withDefaults(defineProps<{
  placeholder?: string
  max?: number
  separators?: string[]
  unique?: boolean
  label?: string
  id?: string
  size?: ControlSize
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'list' | 'tag' | 'input'>
  unstyled?: boolean
}>(), { size: undefined, max: Number.POSITIVE_INFINITY, separators: () => [',', 'Enter'], unique: true, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<string[]>({ default: () => [] })

const emit = defineEmits<{ refuse: [value: string, reason: 'duplicate' | 'limit'] }>()

const part = usePart('tags-input', props)
const field = useField(props)
const ui = useDefaults('TagsInput', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const draft = ref('')
const input = ref<HTMLInputElement>()
const full = computed(() => model.value.length >= props.max)

const joiner = computed(() => {
  const char = props.separators.find(separator => separator.length === 1)
  return char === undefined ? ' ' : `${char} `
})

function add(...raw: string[]): void {
  const list = [...model.value]
  const left: string[] = []
  for (const value of raw.map(piece => piece.trim()).filter(piece => piece !== '')) {
    if (list.length >= props.max) {
      emit('refuse', value, 'limit')
      left.push(value)
    }
    else if (props.unique && list.includes(value)) {
      emit('refuse', value, 'duplicate')
    }
    else {
      list.push(value)
    }
  }
  draft.value = left.join(joiner.value)
  if (list.length !== model.value.length) {
    model.value = list
  }
}

function remove(index: number): void {
  model.value = model.value.filter((_, at) => at !== index)
  input.value?.focus()
}

function keydown(event: KeyboardEvent): void {
  if (composing(event)) {
    return
  }
  if (props.separators.includes(event.key)) {
    event.preventDefault()
    add(draft.value)
    return
  }
  if (event.key === 'Backspace' && draft.value === '' && model.value.length > 0) {
    remove(model.value.length - 1)
  }
}

function paste(event: ClipboardEvent): void {
  const text = event.clipboardData?.getData('text') ?? ''
  const chars = props.separators.filter(separator => separator.length === 1).map(char => char.replace(/[\\\]^-]/g, '\\$&'))
  const lines = props.separators.includes('Enter')
  const splitter = new RegExp([chars.length > 0 && `[${chars.join('')}]`, lines && '\\r\\n|\\r|\\n'].filter(Boolean).join('|'))
  if ((chars.length === 0 && !lines) || !splitter.test(text)) {
    return
  }
  event.preventDefault()
  const field = event.target as HTMLInputElement
  const from = field.selectionStart ?? draft.value.length
  const to = field.selectionEnd ?? from
  add(...`${draft.value.slice(0, from)}${text}${draft.value.slice(to)}`.split(splitter))
}
</script>

<template>
  <div v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value })" @click="input?.focus()">
    <ul v-if="model.length > 0" v-bind="part('list')" :aria-label="label">
      <li v-for="(tag, index) in model" :key="tag + index">
        <Tag v-bind="part('tag')" size="sm" removable :disabled="field.disabled.value" @remove="remove(index)">{{ tag }}</Tag>
      </li>
    </ul>
    <input
      :id="field.id.value"
      ref="input"
      v-model="draft"
      v-bind="part('input')"
      type="text"
      enterkeyhint="enter"
      :placeholder="model.length === 0 ? placeholder : undefined"
      :aria-label="label"
      :aria-describedby="field.describedBy.value"
      :aria-invalid="field.invalid.value ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      :disabled="field.disabled.value"
      :readonly="full"
      :title="full ? t('tags_full', { max }) : undefined"
      @keydown="keydown"
      @paste="paste"
      @blur="add(draft)"
    />
  </div>
</template>
