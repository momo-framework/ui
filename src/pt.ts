import { computed, mergeProps } from 'vue'
import type { ComputedRef } from 'vue'
import type { PartNames } from './parts.ts'
import { useConfig } from './state/kit.ts'

type Attrs = Record<string, unknown>

export type PartValue<S = Record<string, unknown>> = Attrs | string | ((context: { props: Record<string, unknown>, state: S }) => Attrs | string | undefined)

export type PassThrough<Parts extends string = string, S = Record<string, unknown>> = Partial<Record<Parts, PartValue<S>>>

export type GlobalPassThrough = { [Scope in keyof PartNames]?: PassThrough<PartNames[Scope]> }

type Scopes = Partial<Record<string, PassThrough>>

export function usePart<S extends Record<string, unknown>>(scope: string, props: { pt?: PassThrough | undefined, unstyled?: boolean | undefined }) {
  const config = useConfig()
  const unstyled: ComputedRef<boolean> = computed(() => props.unstyled ?? config.unstyled)

  const part = (name: string, state = {} as S, own?: Attrs): Attrs => {
    const base: Attrs = { 'data-scope': scope, 'data-part': name }
    writeState(base, state)
    if (name === 'root' && !unstyled.value) {
      base.class = `m-${scope}`
    }
    const plain = own ? mergeProps(base, own) : base
    const inner = props.pt?.[name]
    const outer = (config.pt as Scopes)[scope]?.[name]
    if (inner === undefined && outer === undefined) {
      return plain
    }
    const context = { props: props as Record<string, unknown>, state }
    const local = resolve(inner, context)
    const global = local && !config.ptOptions.mergeSections ? undefined : resolve(outer, context)
    if (!config.ptOptions.mergeProps && (config.ptOptions.mergeSections || !local)) {
      return { ...plain, ...global, ...local }
    }
    return mergeProps(plain, global ?? {}, local ?? {})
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

const names = new Map<string, string>()

function dataName(key: string): string {
  let name = names.get(key)
  if (name === undefined) {
    name = `data-${key.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase()}`
    names.set(key, name)
  }
  return name
}

function writeState(attrs: Attrs, state: Record<string, unknown>): void {
  for (const key in state) {
    const value = state[key]
    if (value === true) {
      attrs[dataName(key)] = ''
    }
    else if (value !== false && value !== undefined && value !== null) {
      attrs[dataName(key)] = String(value)
    }
  }
}
