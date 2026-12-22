import { computed, inject, provide, toValue } from 'vue'
import type { ComputedRef, InjectionKey, MaybeRefOrGetter } from 'vue'
import type { DefaultProps } from './default-props.ts'
import { useConfig } from './kit.ts'

export type ComponentDefaults = { [Name in keyof DefaultProps]?: Partial<DefaultProps[Name]> }

type Values = Partial<Record<string, Record<string, unknown>>>

type Known<Name extends string> = Name extends keyof DefaultProps ? { [Key in keyof DefaultProps[Name]]?: NonNullable<DefaultProps[Name][Key]> } : object

export type Resolved<P, D> = Omit<P, keyof D> & { [K in keyof D]-?: K extends keyof P ? NonNullable<P[K]> : D[K] }

const DEFAULTS: InjectionKey<ComputedRef<ComponentDefaults>> = Symbol('momo-defaults')

export function defineDefaults(values: ComponentDefaults): ComponentDefaults {
  return values
}

function merge(outer: Values, inner: Values): Values {
  const out: Values = { ...outer }
  for (const [name, values] of Object.entries(inner)) {
    out[name] = { ...outer[name], ...values }
  }
  return out
}

export function provideDefaults(values: MaybeRefOrGetter<ComponentDefaults>): ComputedRef<ComponentDefaults> {
  const outer = inject(DEFAULTS, null)
  const merged = computed<ComponentDefaults>(() => merge(outer?.value ?? {}, toValue(values)))
  provide(DEFAULTS, merged)
  return merged
}

export function useDefaults<Name extends string, P extends object, D extends Known<Name>>(name: Name, props: P, fallback: D, inherited?: () => Partial<Record<keyof D, unknown>>): ComputedRef<Resolved<P, D>> {
  const config = useConfig()
  const parent = inject(DEFAULTS, null)

  return computed(() => {
    const own = props as Record<string, unknown>
    const nearest = (parent?.value as Values | undefined)?.[name] ?? {}
    const global = (config.defaults as Values)[name] ?? {}
    const base = fallback as Record<string, unknown>
    const outer = (inherited?.() ?? {}) as Record<string, unknown>
    const out: Record<string, unknown> = { ...own }
    for (const key of new Set([...Object.keys(base), ...Object.keys(global), ...Object.keys(nearest)])) {
      out[key] = own[key] ?? outer[key] ?? nearest[key] ?? global[key] ?? base[key]
    }
    return out as Resolved<P, D>
  })
}
