<script setup lang="ts">
import { useId, useSlots } from 'vue'
import { useT } from '../config.ts'
import type { Tone } from '../composables/toast.ts'
import { useDefaults } from '../composables/defaults.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{
  tone?: Tone
  size?: 'sm' | 'md'
  removable?: boolean
  label?: string
  disabled?: boolean
  pt?: PassThrough<'root' | 'leading' | 'label' | 'trailing' | 'remove'>
  unstyled?: boolean
}>(), { tone: undefined, size: undefined })

const emit = defineEmits<{ remove: [] }>()

defineSlots<{
  default?: () => unknown
  leading?: () => unknown
  trailing?: () => unknown
}>()

const ui = useDefaults('Tag', props, { tone: 'neutral' as Tone, size: 'md' as 'sm' | 'md' })
const part = usePart('tag', props)
const t = useT()
const id = useId()
const slots = useSlots()
</script>

<template>
  <span v-bind="part('root', { tone: ui.tone, size: ui.size, removable, trailing: Boolean(slots.trailing), disabled })">
    <span v-if="$slots.leading" v-bind="part('leading')" aria-hidden="true"><slot name="leading" /></span>
    <span :id="`${id}-label`" v-bind="part('label')"><slot>{{ label }}</slot></span>
    <span v-if="$slots.trailing" v-bind="part('trailing')"><slot name="trailing" /></span>
    <button
      v-if="removable"
      v-bind="part('remove')"
      type="button"
      :disabled="disabled"
      :aria-labelledby="`${id}-remove ${id}-label`"
      @click="emit('remove')"
    >
      <span :id="`${id}-remove`" hidden>{{ t('remove') }}</span>
      <Icon :name="ICON.x" />
    </button>
  </span>
</template>
