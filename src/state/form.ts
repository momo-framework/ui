import { inject, onBeforeUnmount, provide } from 'vue'
import type { ComputedRef, InjectionKey, Ref } from 'vue'

export interface FormField {
  id: ComputedRef<string>
  element: () => HTMLElement | undefined
  name: ComputedRef<string>
  problem: ComputedRef<string | null>
  target?: () => HTMLElement | undefined
  untouch: () => void
}

export interface FieldBinding<Value> {
  'name': string
  'value': Value
  'onUpdate:value': (value: Value) => void
}

export interface ControlBinding<Value> {
  'modelValue': Value
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  'onUpdate:modelValue': (value: any) => void
}

export interface FormContext {
  submitted: Ref<boolean>
  disabled: ComputedRef<boolean>
  values: ComputedRef<Readonly<Record<string, unknown>> | undefined>
  write: (name: string, value: unknown) => void
  register: (field: FormField) => void
}

const FORM: InjectionKey<FormContext> = Symbol('momo-form')

export function provideForm(context: FormContext): void {
  provide(FORM, context)
}

export function useForm(): FormContext | null {
  return inject(FORM, null)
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
