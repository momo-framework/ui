<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { provideForm, useFormRegistry } from '../composables/form.ts'
import { focusable } from '../composables/focus.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

export interface FormProblem {
  name: string
  message: string
}

const props = withDefaults(defineProps<{
  values?: Readonly<Record<string, unknown>>
  disabled?: boolean
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { disabled: false })

const emit = defineEmits<{
  submit: [event: SubmitEvent | Event]
  invalid: [problems: FormProblem[]]
  reset: []
}>()

defineSlots<{
  default?: (props: { submitted: boolean }) => unknown
}>()

const part = usePart('form', props)
const root = ref<HTMLFormElement>()
const submitted = ref(false)
const { fields, register } = useFormRegistry()

provideForm({ submitted, disabled: computed(() => props.disabled), values: computed(() => props.values), register })

const ordered = () => [...fields].filter(field => field.element() !== undefined).sort((a, b) => ((a.element() as Node).compareDocumentPosition(b.element() as Node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))

function problems(): FormProblem[] {
  return ordered().flatMap(field => (field.problem.value === null ? [] : [{ name: field.name.value, message: field.problem.value }]))
}

function validate(): FormProblem[] {
  submitted.value = true
  return problems()
}

async function submit(event: Event): Promise<void> {
  if (props.disabled) {
    return
  }
  const found = validate()
  if (found.length === 0) {
    emit('submit', event)
    return
  }
  emit('invalid', found)
  await nextTick()
  const first = ordered().find(field => field.problem.value !== null && field.element()?.isConnected)
  const control = first && (document.getElementById(first.id.value) ?? focusable(first.element() as HTMLElement)[0])
  control?.focus()
}

function reset(): void {
  submitted.value = false
  fields.forEach(field => field.untouch())
  emit('reset')
}

defineExpose({ validate, reset, submit: () => root.value?.requestSubmit() })
</script>

<template>
  <form ref="root" v-bind="part('root', { submitted, disabled })" novalidate :aria-disabled="disabled ? 'true' : undefined" @submit.prevent="submit" @reset.prevent="reset">
    <slot :submitted="submitted" />
  </form>
</template>
