import { computed, inject, provide, useId } from 'vue'
import type { ComputedRef, InjectionKey } from 'vue'
import type { ControlSize } from '../scale.ts'

export interface FieldContext {
  id: ComputedRef<string>
  describedBy: ComputedRef<string | undefined>
  labelledBy?: ComputedRef<string | undefined>
  invalid: ComputedRef<boolean>
  required: ComputedRef<boolean>
  disabled: ComputedRef<boolean>
  size?: ComputedRef<ControlSize | undefined>
}

const FIELD: InjectionKey<FieldContext> = Symbol('momo-field')

export function provideField(context: FieldContext): void {
  provide(FIELD, context)
}

export function useField(props: { id?: string | undefined, invalid?: boolean | undefined, disabled?: boolean | undefined, required?: boolean | undefined }) {
  const field = inject(FIELD, null)
  const own = useId()

  return {
    id: computed(() => props.id ?? field?.id.value ?? own),
    describedBy: computed(() => field?.describedBy.value),
    labelledBy: computed(() => field?.labelledBy?.value),
    invalid: computed(() => props.invalid ?? field?.invalid.value ?? false),
    disabled: computed(() => props.disabled ?? field?.disabled.value ?? false),
    required: computed(() => props.required ?? field?.required.value ?? false),
  }
}

export function inheritFieldSize(): () => { size: ControlSize | undefined } {
  const field = inject(FIELD, null)
  return () => ({ size: field?.size?.value })
}
