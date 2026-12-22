<script setup lang="ts">
import { computed } from 'vue'
import { inheritFieldSize, useDraft, useField } from '../composables/field.ts'
import { useDefaults } from '../composables/defaults.ts'
import { useDurationText } from './DurationInput.text.ts'
import type { ControlSize } from '../scale.ts'
import { useLang } from '../composables/locale.ts'
import { useT } from '../config.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'
import Menu from './Menu.vue'
import type { MenuItem } from './Menu.vue'
import SystemGlyph from './SystemGlyph.vue'

const props = withDefaults(defineProps<{
  min?: number
  max?: number
  step?: number
  presets?: number[]
  locale?: string
  placeholder?: string
  clearable?: boolean
  size?: ControlSize
  id?: string
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'end' | 'input' | 'trigger' | 'icon' | 'clear'>
  unstyled?: boolean
}>(), { min: 0, max: undefined, step: 5, presets: () => [15, 30, 45, 60, 90, 120], clearable: false, size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<number | null>({ default: null })

const emit = defineEmits<{ validity: [valid: boolean] }>()

const part = usePart('duration-input', props)
const field = useField(props)
const ui = useDefaults('DurationInput', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const lang = useLang(props)
const { text, problem, wrong, example, commit, nudge, restore, show } = useDurationText(model, { step: () => props.step, locale: lang, limits: () => props })
useDraft(() => (problem.value === 'format' ? t('duration_format', { example: example.value }) : problem.value && t('out_of_range')), restore, valid => emit('validity', valid))
const flagged = computed(() => field.invalid.value || wrong.value)

const items = computed<MenuItem[]>(() => props.presets
  .filter(minutes => minutes >= props.min && (props.max === undefined || minutes <= props.max))
  .map(minutes => ({ label: show(minutes), checked: model.value === minutes, onSelect: () => {
    model.value = minutes
    restore()
  } })))
</script>

<template>
  <div v-bind="part('root', { size: ui.size, invalid: flagged, disabled: field.disabled.value, filled: model !== null })">
    <input
      :id="field.id.value"
      v-model="text"
      v-bind="part('input')"
      type="text"
      inputmode="text"
      autocomplete="off"
      :placeholder="placeholder ?? example"
      :title="t('duration_format', { example })"
      :disabled="field.disabled.value"
      :aria-describedby="field.describedBy.value"
      :aria-invalid="flagged ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      @blur="commit"
      @keydown.enter.prevent="commit"
      @keydown="nudge"
    />
    <span v-bind="part('end')">
      <button v-if="clearable && model !== null && !field.disabled.value" v-bind="part('clear')" type="button" :aria-label="t('clear')" @click="model = null">
        <SystemGlyph name="clear" />
      </button>
      <Menu v-if="items.length" :items="items" :label="t('choose_duration')" :unstyled="unstyled">
        <template #trigger="{ props: trigger }">
          <button v-bind="{ ...trigger, ...part('trigger') }" type="button" :aria-label="t('choose_duration')" :disabled="field.disabled.value">
            <Icon v-bind="part('icon')" :name="ICON.clock" />
          </button>
        </template>
      </Menu>
    </span>
  </div>
</template>
