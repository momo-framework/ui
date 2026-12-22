import { computed, getCurrentInstance } from 'vue'
import type { Ref, WritableComputedRef } from 'vue'

export interface Range<Value> {
  from: Value | null
  to: Value | null
}

export interface RangeModel<Value> {
  from: WritableComputedRef<Value | null>
  to: WritableComputedRef<Value | null>
  set: (next: Partial<Range<Value>>) => void
}

export function useRangeModel<Value>(from: Ref<Value | null>, to: Ref<Value | null>, range: Ref<Range<Value> | null | undefined>): RangeModel<Value> {
  const given = getCurrentInstance()?.vnode.props
  const whole = Boolean(given && 'range' in given)
  const now = (): Range<Value> => (whole ? { from: range.value?.from ?? null, to: range.value?.to ?? null } : { from: from.value, to: to.value })

  const set = (next: Partial<Range<Value>>) => {
    const was = now()
    const all = { ...was, ...next }
    if (all.from === was.from && all.to === was.to) {
      return
    }
    from.value = all.from
    to.value = all.to
    range.value = all.from === null && all.to === null ? null : all
  }

  return {
    from: computed({ get: () => now().from, set: value => set({ from: value }) }),
    to: computed({ get: () => now().to, set: value => set({ to: value }) }),
    set,
  }
}
