<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { inheritFieldSize, useEmptyWhen, useField } from '../state/field.ts'
import { useDefaults } from '../state/defaults.ts'
import type { ControlSize } from '../scale.ts'
import { useT } from '../state/kit.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{
  max?: number
  label?: string
  name?: string
  readonly?: boolean
  id?: string
  size?: ControlSize
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'item' | 'input' | 'icon'>
  unstyled?: boolean
}>(), { size: undefined, max: 5, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<number>({ default: 0 })
useEmptyWhen(() => model.value === 0)

const part = usePart('rating', props)
const field = useField(props)
const ui = useDefaults('Rating', props, { size: 'md' as ControlSize }, inheritFieldSize())
const t = useT()
const own = useId()
const hover = ref(0)
const shown = computed(() => hover.value || model.value)
watch(model, () => (hover.value = 0))
const stars = computed(() => Array.from({ length: props.max }, (_, index) => index + 1))
</script>

<template>
  <div
    v-if="readonly"
    v-bind="part('root', { size: ui.size, readonly: true })"
    role="img"
    :aria-label="t('rating_value', { value: model, max })"
  >
    <span v-for="star in stars" :key="star" v-bind="part('item', { filled: star <= model })">
      <Icon v-bind="part('icon')" :name="ICON.star" />
    </span>
  </div>
  <div
    v-else
    :id="field.id.value"
    v-bind="part('root', { size: ui.size, invalid: field.invalid.value, disabled: field.disabled.value })"
    role="radiogroup"
    :aria-label="label ?? (field.labelledBy.value ? undefined : t('rating'))"
    :aria-labelledby="label ? undefined : field.labelledBy.value"
    :aria-describedby="field.describedBy.value"
    :aria-invalid="field.invalid.value ? 'true' : undefined"
    :aria-required="field.required.value ? 'true' : undefined"
    @mouseleave="hover = 0"
  >
    <label v-for="star in stars" :key="star" v-bind="part('item', { filled: star <= shown })" @mouseenter="hover = field.disabled.value ? 0 : star">
      <input
        v-bind="part('input')"
        type="radio"
        :name="name ?? own"
        :value="star"
        :checked="star === model"
        :disabled="field.disabled.value"
        :aria-label="t('rating_value', { value: star, max })"
        @change="model = star"
      />
      <Icon v-bind="part('icon')" :name="ICON.star" />
    </label>
  </div>
</template>
