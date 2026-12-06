import { computed, inject, provide, toValue } from 'vue'
import type { ComputedRef, InjectionKey, MaybeRefOrGetter } from 'vue'
import { useConfig } from '../config.ts'

export type ComponentDefaults = Partial<Record<string, Record<string, unknown>>>

export type Resolved<P, D> = Omit<P, keyof D> & { [K in keyof D]-?: K extends keyof P ? NonNullable<P[K]> : D[K] }

const DEFAULTS: InjectionKey<ComputedRef<ComponentDefaults>> = Symbol('momo-defaults')

function merge(outer: ComponentDefaults, inner: ComponentDefaults): ComponentDefaults {
  const out: ComponentDefaults = { ...outer }
  for (const [name, values] of Object.entries(inner)) {
    out[name] = { ...outer[name], ...values }
  }
  return out
}

export function provideDefaults(values: MaybeRefOrGetter<ComponentDefaults>): ComputedRef<ComponentDefaults> {
  const outer = inject(DEFAULTS, null)
  const merged = computed(() => merge(outer?.value ?? {}, toValue(values)))
  provide(DEFAULTS, merged)
  return merged
}

export function useDefaults<P extends object, D extends object>(name: string, props: P, fallback: D, inherited?: () => Partial<Record<keyof D, unknown>>): ComputedRef<Resolved<P, D>> {
  const config = useConfig()
  const parent = inject(DEFAULTS, null)

  return computed(() => {
    const own = props as Record<string, unknown>
    const nearest = parent?.value[name] ?? {}
    const global = config.defaults[name] ?? {}
    const base = fallback as Record<string, unknown>
    const outer = (inherited?.() ?? {}) as Record<string, unknown>
    const out: Record<string, unknown> = { ...own }
    for (const key of new Set([...Object.keys(base), ...Object.keys(global), ...Object.keys(nearest)])) {
      out[key] = own[key] ?? outer[key] ?? nearest[key] ?? global[key] ?? base[key]
    }
    return out as Resolved<P, D>
  })
}
