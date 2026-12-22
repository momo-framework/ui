import { computed, ref, shallowRef } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { useT } from './kit.ts'

export interface SubmitOptions {
  message?: (error: unknown) => string
}

export interface Submission<Args extends unknown[]> {
  pending: Readonly<Ref<boolean>>
  error: Readonly<Ref<unknown>>
  message: ComputedRef<string | null>
  submit: (...args: Args) => Promise<boolean>
  retry: () => Promise<boolean>
  forget: () => void
}

export function useSubmit<Args extends unknown[]>(send: (...args: Args) => unknown, options: SubmitOptions = {}): Submission<Args> {
  const t = useT()
  const pending = ref(false)
  const failure = shallowRef<{ error: unknown } | null>(null)
  let last: Args | undefined

  async function submit(...args: Args): Promise<boolean> {
    if (pending.value) {
      return false
    }
    last = args
    pending.value = true
    failure.value = null
    try {
      await send(...args)
      return true
    }
    catch (error) {
      failure.value = { error }
      return false
    }
    finally {
      pending.value = false
    }
  }

  return {
    pending,
    error: computed(() => failure.value?.error),
    message: computed(() => (failure.value ? options.message?.(failure.value.error) ?? t('submit_failed') : null)),
    submit,
    retry: async () => (last ? submit(...last) : false),
    forget: () => {
      failure.value = null
    },
  }
}
