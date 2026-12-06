import { shallowRef } from 'vue'
import { warnOnce } from '../composables/warn-once.ts'
import type { ShallowRef } from 'vue'
import { LUCIDE } from './lucide.ts'
import { normalizeIcon, parseSvg } from './resolve.ts'
import type { IconCollection, IconData, IconifyAlias, IconifyIcon, IconifyJSON } from './types.ts'

const BUILT_IN: Record<string, Record<string, IconData>> = { lucide: LUCIDE }

const collections = new Map<string, Map<string, IconData>>()
const remote = new Map<string, ShallowRef<IconData | null>>()
const pending = new Set<string>()

function isIconSet(collection: IconCollection): collection is IconifyJSON {
  const icons = (collection as { icons?: unknown }).icons
  return typeof icons === 'object' && icons !== null && typeof (icons as { body?: unknown }).body !== 'string'
}

function transformOf(alias: IconifyAlias, width: number, height: number): string {
  const steps: string[] = []
  if (alias.rotate) {
    steps.push(`rotate(${(alias.rotate % 4) * 90} ${width / 2} ${height / 2})`)
  }
  if (alias.hFlip) {
    steps.push(`translate(${width} 0) scale(-1 1)`)
  }
  if (alias.vFlip) {
    steps.push(`translate(0 ${height}) scale(1 -1)`)
  }
  return steps.join(' ')
}

function resolveAlias(set: IconifyJSON, name: string, seen = new Set<string>()): IconifyIcon | null {
  const own = set.icons[name]
  if (own) {
    return { width: set.width, height: set.height, ...own }
  }
  const alias = set.aliases?.[name]
  if (!alias || seen.has(name)) {
    return null
  }
  seen.add(name)
  const parent = resolveAlias(set, alias.parent, seen)
  if (!parent) {
    return null
  }
  const icon = { ...parent, width: alias.width ?? parent.width, height: alias.height ?? parent.height }
  const transform = transformOf(alias, icon.width ?? 24, icon.height ?? 24)
  return transform ? { ...icon, body: `<g transform="${transform}">${icon.body}</g>` } : icon
}

function entriesOf(collection: IconCollection): [string, IconData | IconifyIcon][] {
  if (!isIconSet(collection)) {
    return Object.entries(collection)
  }
  const names = [...Object.keys(collection.icons), ...Object.keys(collection.aliases ?? {})]
  return names.flatMap((name) => {
    const icon = resolveAlias(collection, name)
    return icon ? [[name, icon] as [string, IconifyIcon]] : []
  })
}

export function registerIconCollection(prefix: string, icons: IconCollection): void {
  const collection = collections.get(prefix) ?? new Map<string, IconData>()
  collections.set(prefix, collection)
  for (const [name, icon] of entriesOf(icons)) {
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

export function reportBareIconName(name: string): void {
  warnOnce(`icon-name:${name}`, `Icon name "${name}" has no collection. Write it as "prefix:name", such as "lucide:trash-2".`)
}

export function reportMissingIcon(prefix: string, name: string): void {
  const full = `${prefix}:${name}`
  warnOnce(`icon:${full}`, `Icon "${full}" is not registered. Register its collection with registerIconCollection(), or turn on icons.fallbackToApi to load it from Iconify.`)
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
