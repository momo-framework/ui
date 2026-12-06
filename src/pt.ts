import { computed, mergeProps } from 'vue'
import type { ComputedRef } from 'vue'
import { useConfig } from './config.ts'

type Attrs = Record<string, unknown>

export type PartValue<S = Record<string, unknown>> = Attrs | string | ((context: { props: Record<string, unknown>, state: S }) => Attrs | string | undefined)

export type PassThrough<Parts extends string = string, S = Record<string, unknown>> = Partial<Record<Parts, PartValue<S>>>

export type GlobalPassThrough = Record<string, PassThrough>

export function usePart<S extends Record<string, unknown>>(scope: string, props: { pt?: PassThrough | undefined, unstyled?: boolean | undefined }) {
  const config = useConfig()
  const unstyled: ComputedRef<boolean> = computed(() => props.unstyled ?? config.unstyled)

  const part = (name: string, state = {} as S, own: Attrs = {}): Attrs => {
    const context = { props: props as Record<string, unknown>, state }
    const base: Attrs = {
      'data-scope': scope,
      'data-part': name,
      ...dataState(state),
      ...(name === 'root' && !unstyled.value ? { class: `m-${scope}` } : {}),
    }
    const global = resolve(config.pt[scope]?.[name], context)
    const local = resolve(props.pt?.[name], context)

    if (!config.ptOptions.mergeSections && local) {
      return mergeProps(base, own, local)
    }
    if (!config.ptOptions.mergeProps) {
      return { ...mergeProps(base, own), ...global, ...local }
    }
    return mergeProps(base, own, global ?? {}, local ?? {})
  }

  return Object.assign(part, {
    styled: (name: string): string | undefined => (unstyled.value ? undefined : name),
    unstyled,
  })
}

function resolve(value: PartValue | undefined, context: { props: Record<string, unknown>, state: Record<string, unknown> }): Attrs | undefined {
  const out = typeof value === 'function' ? value(context) : value
  return typeof out === 'string' ? { class: out } : out
}

function dataState(state: Record<string, unknown>): Attrs {
  const out: Attrs = {}
  for (const [key, value] of Object.entries(state)) {
    if (value === true) {
      out[`data-${kebab(key)}`] = ''
    }
    else if (value !== false && value !== undefined && value !== null) {
      out[`data-${kebab(key)}`] = String(value)
    }
  }
  return out
}

function kebab(value: string): string {
  return value.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase()
}
