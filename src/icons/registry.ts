import { shallowRef } from 'vue'
import type { ShallowRef } from 'vue'
import { LUCIDE } from './lucide.ts'
import { normalizeIcon, parseSvg } from './resolve.ts'
import type { IconData, IconifyIcon } from './types.ts'

const BUILT_IN: Record<string, Record<string, IconData>> = { lucide: LUCIDE }

const collections = new Map<string, Map<string, IconData>>()
const remote = new Map<string, ShallowRef<IconData | null>>()
const pending = new Set<string>()

export function registerIconCollection(prefix: string, icons: Record<string, IconData | IconifyIcon>): void {
  const collection = collections.get(prefix) ?? new Map<string, IconData>()
  collections.set(prefix, collection)
  for (const [name, icon] of Object.entries(icons)) {
    collection.set(name, normalizeIcon(icon))
  }
}

export function lookupIcon(prefix: string, name: string): IconData | null {
  return collections.get(prefix)?.get(name) ?? BUILT_IN[prefix]?.[name] ?? null
}

export function resetIconRegistry(): void {
  collections.clear()
  remote.clear()
  pending.clear()
}

export function loadRemoteIcon(endpoint: string, prefix: string, name: string): ShallowRef<IconData | null> {
  const key = `${endpoint}/${prefix}/${name}`
  const entry = remote.get(key) ?? shallowRef<IconData | null>(null)
  remote.set(key, entry)
  if (entry.value || pending.has(key) || typeof fetch === 'undefined') {
    return entry
  }
  pending.add(key)
  fetch(`${key}.svg`)
    .then(response => (response.ok ? response.text() : null))
    .then((svg) => {
      if (svg) {
        entry.value = parseSvg(svg)
      }
    })
    .catch(() => undefined)
    .finally(() => pending.delete(key))
  return entry
}
