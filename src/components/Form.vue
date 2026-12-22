<script setup lang="ts" generic="Values extends object = Record<string, unknown>">
import { computed, nextTick, ref } from 'vue'
import { provideForm, useFormRegistry } from '../state/form.ts'
import type { FieldBinding, FormField } from '../state/form.ts'
import { canFocus, focusable } from '../composables/focus.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'

export interface FormProblem {
  name: string
  message: string
}

const props = withDefaults(defineProps<{
  values?: Readonly<Values>
  disabled?: boolean
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { disabled: false })

const emit = defineEmits<{
  'submit': [event: SubmitEvent | Event]
  'invalid': [problems: FormProblem[]]
  'reset': []
  'update:values': [values: Values]
}>()

defineSlots<{
  default?: (props: { submitted: boolean, field: <Name extends keyof Values & string>(name: Name) => FieldBinding<Values[Name]> }) => unknown
}>()

const part = usePart('form', props)
const root = ref<HTMLFormElement>()
const submitted = ref(false)
const { fields, register } = useFormRegistry()

let written: Values | undefined

function write(name: string, value: unknown): void {
  written = { ...(written ?? props.values as Values), [name]: value }
  emit('update:values', written)
  void nextTick(() => (written = undefined))
}

const field = <Name extends keyof Values & string>(name: Name): FieldBinding<Values[Name]> => ({
  'name': name,
  'value': (props.values as Values)[name],
  'onUpdate:value': value => write(name, value),
})

provideForm({ submitted, disabled: computed(() => props.disabled), values: computed(() => props.values as Readonly<Record<string, unknown>> | undefined), write, register })

const ordered = () => [...fields].filter(field => field.element() !== undefined).sort((a, b) => ((a.element() as Node).compareDocumentPosition(b.element() as Node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))

const problemsOf = (list: FormField[]): FormProblem[] => list.flatMap(field => (field.problem.value === null ? [] : [{ name: field.name.value, message: field.problem.value }]))

function validate(): FormProblem[] {
  submitted.value = true
  return problemsOf(ordered())
}

function controlOf(field: FormField): HTMLElement | undefined {
  const root = field.element() as HTMLElement
  const named = field.target?.() ?? document.getElementById(field.id.value) ?? undefined
  if (named && canFocus(named)) {
    return named
  }
  return (named && focusable(named)[0]) ?? focusable(root)[0]
}

async function submit(event: Event): Promise<void> {
  if (props.disabled) {
    return
  }
  submitted.value = true
  const list = ordered()
  const found = problemsOf(list)
  if (found.length === 0) {
    emit('submit', event)
    return
  }
  emit('invalid', found)
  await nextTick()
  const first = list.find(field => field.problem.value !== null && field.element()?.isConnected)
  if (first) {
    controlOf(first)?.focus()
  }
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
    <slot :submitted="submitted" :field="field" />
  </form>
</template>
