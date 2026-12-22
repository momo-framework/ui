<script setup lang="ts">
import { computed, ref } from 'vue'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { useT } from '../config.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'
import SystemGlyph from './SystemGlyph.vue'

const props = withDefaults(defineProps<{
  accept?: string
  multiple?: boolean
  maxBytes?: number
  maxFiles?: number
  label?: string
  hint?: string
  id?: string
  size?: ControlSize
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'zone' | 'icon' | 'label' | 'hint' | 'input' | 'list' | 'file' | 'name' | 'size' | 'remove'>
  unstyled?: boolean
}>(), { size: undefined, multiple: false, maxBytes: Number.POSITIVE_INFINITY, maxFiles: Number.POSITIVE_INFINITY, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<File[]>({ default: () => [] })

const emit = defineEmits<{ refuse: [file: File, reason: 'type' | 'size' | 'count'] }>()

const part = usePart('file-upload', props)
const field = useField(props)
const ui = useDefaults('FileUpload', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const over = ref(false)
const units = ['B', 'KB', 'MB', 'GB']

const limit = computed(() => (props.multiple ? props.maxFiles : 1))

function bytesOf(bytes: number): string {
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`
}

function accepted(file: File): boolean {
  if (!props.accept) {
    return true
  }
  return props.accept.split(',').map(rule => rule.trim().toLowerCase()).some((rule) => {
    if (rule.startsWith('.')) {
      return file.name.toLowerCase().endsWith(rule)
    }
    if (rule.endsWith('*')) {
      return file.type.toLowerCase().startsWith(rule.slice(0, -1))
    }
    return file.type.toLowerCase() === rule
  })
}

function take(files: FileList | File[] | null | undefined): void {
  const kept = props.multiple ? [...model.value] : []
  for (const file of Array.from(files ?? [])) {
    if (!accepted(file)) {
      emit('refuse', file, 'type')
    }
    else if (file.size > props.maxBytes) {
      emit('refuse', file, 'size')
    }
    else if (kept.length >= limit.value) {
      emit('refuse', file, 'count')
    }
    else {
      kept.push(file)
    }
  }
  if (props.multiple || kept.length > 0) {
    model.value = kept
  }
}

function choose(event: Event): void {
  const target = event.target as HTMLInputElement
  take(target.files)
  target.value = ''
}

function drop(event: DragEvent): void {
  over.value = false
  if (!field.disabled.value) {
    take(event.dataTransfer?.files)
  }
}

function leave(event: DragEvent): void {
  const zone = event.currentTarget as HTMLElement
  if (!(event.relatedTarget instanceof Node && zone.contains(event.relatedTarget))) {
    over.value = false
  }
}

function remove(index: number): void {
  model.value = model.value.filter((_, at) => at !== index)
}
</script>

<template>
  <div v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value })">
    <label
      v-bind="part('zone', { over })"
      @dragenter.prevent="over = !field.disabled.value"
      @dragover.prevent
      @dragleave.prevent="leave"
      @drop.prevent="drop"
    >
      <Icon v-bind="part('icon')" :name="ICON.upload" />
      <span v-bind="part('label')">{{ label ?? t('upload_choose') }}</span>
      <span v-bind="part('hint')">{{ hint ?? t('upload_drop') }}</span>
      <input
        :id="field.id.value"
        v-bind="part('input')"
        type="file"
        :accept="accept"
        :multiple="multiple"
        :disabled="field.disabled.value"
        :aria-describedby="field.describedBy.value"
        :aria-invalid="field.invalid.value ? 'true' : undefined"
        :aria-required="field.required.value ? 'true' : undefined"
        @change="choose"
      />
    </label>
    <ul v-if="model.length > 0" v-bind="part('list')">
      <li v-for="(file, index) in model" :key="file.name + index" v-bind="part('file')">
        <span v-bind="part('name')">{{ file.name }}</span>
        <span v-bind="part('size')">{{ bytesOf(file.size) }}</span>
        <button v-bind="part('remove')" type="button" :disabled="field.disabled.value" :aria-label="`${t('remove')} ${file.name}`" @click="remove(index)">
          <SystemGlyph name="close" />
        </button>
      </li>
    </ul>
  </div>
</template>
