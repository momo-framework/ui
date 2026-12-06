import { inject, onBeforeUnmount, provide } from 'vue'
import type { ComputedRef, InjectionKey, Ref } from 'vue'

export type Rule<T = unknown> = (value: T) => string | true | null | undefined

export interface FormField {
  id: ComputedRef<string>
  element: () => HTMLElement | undefined
  name: ComputedRef<string>
  problem: ComputedRef<string | null>
  untouch: () => void
}

export interface FormContext {
  submitted: Ref<boolean>
  disabled: ComputedRef<boolean>
  register: (field: FormField) => void
}

const FORM: InjectionKey<FormContext> = Symbol('momo-form')

export function provideForm(context: FormContext): void {
  provide(FORM, context)
}

export function useForm(): FormContext | null {
  return inject(FORM, null)
}

export function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === false || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0)
}

export function firstProblem(value: unknown, rules: readonly Rule[], required: boolean, emptyText: string): string | null {
  if (isEmpty(value)) {
    return required ? emptyText : null
  }
  for (const rule of rules) {
    const answer = rule(value)
    if (typeof answer === 'string' && answer !== '') {
      return answer
    }
  }
  return null
}

export function useFormRegistry() {
  const fields = new Set<FormField>()
  return {
    fields,
    register: (field: FormField) => {
      fields.add(field)
      onBeforeUnmount(() => fields.delete(field))
    },
  }
}
