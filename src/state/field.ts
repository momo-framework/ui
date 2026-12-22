import { computed, inject, onBeforeUnmount, provide, useAttrs, useId, watch } from 'vue'
import type { ComputedRef, InjectionKey } from 'vue'
import type { ControlSize } from '../scale.ts'

export interface FieldDraft {
  problem: () => string | null
  restore: () => void
  target?: () => HTMLElement | undefined
  empty?: () => boolean
  waiting?: () => boolean
}

export interface FieldContext {
  id: ComputedRef<string>
  describedBy: ComputedRef<string | undefined>
  labelledBy?: ComputedRef<string | undefined>
  invalid: ComputedRef<boolean>
  required: ComputedRef<boolean>
  disabled: ComputedRef<boolean>
  size?: ComputedRef<ControlSize | undefined>
  draft?: (draft: FieldDraft) => () => void
}

const FIELD: InjectionKey<FieldContext> = Symbol('momo-field')

export function provideField(context: FieldContext): void {
  provide(FIELD, context)
}

export function useField(props: { id?: string | undefined, invalid?: boolean | undefined, disabled?: boolean | undefined, required?: boolean | undefined }) {
  const field = inject(FIELD, null)
  const own = useId()
  const attrs = useAttrs()

  return {
    id: computed(() => props.id ?? field?.id.value ?? own),
    describedBy: computed(() => {
      const ids = [attrs['aria-describedby'], field?.describedBy.value].filter(Boolean).join(' ').split(/\s+/)
      return [...new Set(ids)].join(' ') || undefined
    }),
    labelledBy: computed(() => field?.labelledBy?.value),
    invalid: computed(() => props.invalid ?? field?.invalid.value ?? false),
    disabled: computed(() => props.disabled ?? field?.disabled.value ?? false),
    required: computed(() => props.required ?? field?.required.value ?? false),
  }
}

export function useDraft(problem: () => string | null, restore: () => void, report: (valid: boolean) => void, target?: () => HTMLElement | undefined, waiting?: () => boolean): void {
  const drop = inject(FIELD, null)?.draft?.({ problem, restore, target, waiting })
  watch(() => problem() === null, report)
  onBeforeUnmount(() => drop?.())
}

export function inheritFieldSize(): () => { size: ControlSize | undefined } {
  const field = inject(FIELD, null)
  return () => ({ size: field?.size?.value })
}

export function useEmptyWhen(empty: () => boolean): void {
  const drop = inject(FIELD, null)?.draft?.({ problem: () => null, restore: () => {}, empty })
  onBeforeUnmount(() => drop?.())
}
