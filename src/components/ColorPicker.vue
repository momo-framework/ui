<script setup lang="ts">
import { ref, watch } from 'vue'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { useT } from '../config.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

const props = withDefaults(defineProps<{
  swatches?: string[]
  hex?: boolean
  label?: string
  id?: string
  size?: ControlSize
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'native' | 'hex' | 'swatches' | 'swatch'>
  unstyled?: boolean
}>(), { size: undefined, swatches: () => [], hex: true, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<string>({ default: '#000000' })

const part = usePart('color-picker', props)
const field = useField(props)
const ui = useDefaults('ColorPicker', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const text = ref(model.value)

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i

watch(model, (value) => {
  text.value = value
})

function normal(value: string): string | null {
  const hex = HEX.exec(value.trim())?.[1]
  if (!hex) {
    return null
  }
  const digits = hex.length === 3 ? [...hex].map(digit => digit + digit).join('') : hex
  return `#${digits.toLowerCase()}`
}

function commit(value: string): void {
  const color = normal(value)
  if (color) {
    model.value = color
  }
  else {
    text.value = model.value
  }
}
</script>

<template>
  <div v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value })" role="group" :aria-label="label ?? t('color')">
    <input
      :id="hex ? undefined : field.id.value"
      v-bind="part('native')"
      type="color"
      :value="model"
      :disabled="field.disabled.value"
      :aria-label="label ?? t('color')"
      @input="model = ($event.target as HTMLInputElement).value"
    />
    <input
      v-if="hex"
      :id="field.id.value"
      v-model="text"
      v-bind="part('hex')"
      type="text"
      inputmode="text"
      autocomplete="off"
      spellcheck="false"
      maxlength="7"
      :disabled="field.disabled.value"
      :aria-label="t('hex_code')"
      :aria-describedby="field.describedBy.value"
      :aria-invalid="field.invalid.value ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      @change="commit(text)"
      @keydown.enter.prevent="commit(text)"
    />
    <div v-if="swatches.length > 0" v-bind="part('swatches')">
      <button
        v-for="swatch in swatches"
        :key="swatch"
        v-bind="part('swatch', { selected: normal(swatch) === model })"
        type="button"
        :style="{ '--_swatch': swatch }"
        :disabled="field.disabled.value"
        :aria-label="swatch"
        :aria-pressed="normal(swatch) === model"
        @click="commit(swatch)"
      />
    </div>
  </div>
</template>
