<script setup lang="ts" generic="Value">
import { useEnterMotion } from '../motion/enter.ts'
import { computed, ref, shallowReactive, useId, watch } from 'vue'
import { useT } from '../state/kit.ts'
import { provideField } from '../state/field.ts'
import type { FieldDraft } from '../state/field.ts'
import { firstProblem } from '../lib/rules.ts'
import type { Rule } from '../lib/rules.ts'
import { useForm } from '../state/form.ts'
import type { ControlBinding } from '../state/form.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'

const props = withDefaults(defineProps<{
  label?: string
  hint?: string
  error?: string | null
  required?: boolean
  optional?: boolean
  disabled?: boolean
  size?: ControlSize
  id?: string
  name?: string
  value?: Value
  rules?: Rule[]
  pt?: PassThrough<'root' | 'label' | 'marker' | 'control' | 'hint' | 'error'>
  unstyled?: boolean
}>(), { disabled: undefined })

const emit = defineEmits<{ 'update:value': [value: Value] }>()

const NO_RULES: Rule[] = []

const slots = defineSlots<{
  default?: (props: { id: string, invalid: boolean, describedBy: string | undefined, control: ControlBinding<Value> }) => unknown
  label?: () => unknown
  hint?: () => unknown
}>()

const part = usePart('field', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const t = useT()
const own = useId()
const id = computed(() => props.id ?? own)
const form = useForm()
const touched = ref(false)
const root = ref<HTMLElement>()
const disabled = computed(() => props.disabled ?? form?.disabled.value ?? false)
const value = computed(() => (props.value === undefined && props.name ? form?.values.value?.[props.name] : props.value))
const control = computed<ControlBinding<Value>>(() => ({
  'modelValue': value.value as Value,
  'onUpdate:modelValue': (next) => {
    if (props.value === undefined && props.name) {
      form?.write(props.name, next)
    }
    emit('update:value', next)
  },
}))
const drafts = shallowReactive(new Set<FieldDraft>())
const unreadDraft = computed(() => (disabled.value ? undefined : [...drafts].find(draft => draft.problem())))
const unread = computed(() => unreadDraft.value?.problem() ?? null)
const blank = computed(() => [...drafts].some(draft => draft.empty?.()))
const answered = ref(false)
watch(() => props.error, () => {
  answered.value = false
})
watch(value, () => {
  answered.value = !!props.error
})
const outerError = computed(() => (props.error && !answered.value ? props.error : null))
const problem = computed(() => unread.value ?? outerError.value ?? (form && !disabled.value ? firstProblem(blank.value ? null : value.value, props.rules ?? NO_RULES, props.required, t('fill_in')) : null))
const asked = computed(() => touched.value || form?.submitted.value)
const shown = computed(() => outerError.value || (asked.value ? problem.value : unreadDraft.value?.waiting?.() ? null : unread.value))
const invalid = computed(() => Boolean(shown.value))

function left(event: FocusEvent) {
  if (form && !root.value?.contains(event.relatedTarget as Node | null)) {
    touched.value = true
  }
}

form?.register({
  id,
  element: () => root.value,
  name: computed(() => props.name ?? props.label ?? id.value),
  problem,
  target: () => unreadDraft.value?.target?.(),
  untouch: () => {
    touched.value = false
    drafts.forEach(draft => draft.restore())
  },
})
const hinted = computed(() => Boolean(props.hint || slots.hint))
const describedBy = computed(() => [invalid.value && `${id.value}-error`, hinted.value && `${id.value}-hint`].filter(Boolean).join(' ') || undefined)

provideField({
  id,
  describedBy,
  labelledBy: computed(() => (props.label || slots.label ? `${id.value}-label` : undefined)),
  invalid,
  required: computed(() => props.required),
  disabled,
  size: computed(() => props.size),
  draft: (draft) => {
    drafts.add(draft)
    return () => drafts.delete(draft)
  },
})
</script>

<template>
  <div ref="root" v-bind="part('root', { invalid, disabled, required })" @focusout="left">
    <label v-if="label || $slots.label" :id="`${id}-label`" v-bind="part('label')" :for="id">
      <slot name="label">{{ label }}</slot>
      <span v-if="required" v-bind="part('marker')" aria-hidden="true">*</span>
      <span v-else-if="optional" v-bind="part('marker')">{{ t('optional') }}</span>
    </label>
    <div v-bind="part('control')">
      <slot :id="id" :invalid="invalid" :described-by="describedBy" :control="control" />
    </div>
    <p v-if="invalid" :id="`${id}-error`" v-enter="'fade-down'" v-bind="part('error')">{{ shown }}</p>
    <p v-if="hinted" :id="`${id}-hint`" v-bind="part('hint')" :hidden="invalid">
      <slot name="hint">{{ hint }}</slot>
    </p>
  </div>
</template>
