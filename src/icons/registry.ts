import { markRaw, shallowRef } from 'vue'
import type { Raw, ShallowRef } from 'vue'
import { warnOnce } from '../composables/warn-once.ts'
import { fetchableName, normalizeIcon, parseSvg } from './resolve.ts'
import type { IconCollection, IconData, IconifyAlias, IconifyIcon, IconifyJSON } from './types.ts'

interface Turn {
  rotate: number
  hFlip: boolean
  vFlip: boolean
}

interface Prefix {
  sources: IconCollection[]
  cache: Map<string, IconData | null>
  revision: ShallowRef<number>
}

export interface IconStore {
  prefixes: Map<string, Prefix>
}

export function createIconStore(collections: Record<string, IconCollection> = {}): Raw<IconStore> {
  const store: IconStore = markRaw({ prefixes: new Map() })
  for (const [prefix, icons] of Object.entries(collections)) {
    addCollection(store, prefix, icons)
  }
  return store
}

const shared = createIconStore()

function prefixOf(store: IconStore, prefix: string): Prefix {
  let entry = store.prefixes.get(prefix)
  if (!entry) {
    entry = { sources: [], cache: new Map(), revision: shallowRef(0) }
    store.prefixes.set(prefix, entry)
  }
  return entry
}

function isIconSet(collection: IconCollection): collection is IconifyJSON {
  const icons = (collection as { icons?: unknown }).icons
  return typeof icons === 'object' && icons !== null && typeof (icons as { body?: unknown }).body !== 'string'
}

export function turnedIcon(icon: IconifyIcon, turn: Turn): IconData {
  const box = { left: icon.left ?? 0, top: icon.top ?? 0, width: icon.width ?? 24, height: icon.height ?? 24 }
  const steps: string[] = []
  let rotation = turn.rotate
  if (turn.hFlip && turn.vFlip) {
    rotation += 2
  }
  else if (turn.hFlip) {
    steps.push(`translate(${box.width + box.left} ${-box.top})`, 'scale(-1 1)')
    box.top = 0
    box.left = 0
  }
  else if (turn.vFlip) {
    steps.push(`translate(${-box.left} ${box.height + box.top})`, 'scale(1 -1)')
    box.top = 0
    box.left = 0
  }
  rotation = ((rotation % 4) + 4) % 4
  if (rotation === 1) {
    const at = box.height / 2 + box.top
    steps.unshift(`rotate(90 ${at} ${at})`)
  }
  else if (rotation === 2) {
    steps.unshift(`rotate(180 ${box.width / 2 + box.left} ${box.height / 2 + box.top})`)
  }
  else if (rotation === 3) {
    const at = box.width / 2 + box.left
    steps.unshift(`rotate(-90 ${at} ${at})`)
  }
  if (rotation % 2 === 1) {
    ;[box.left, box.top, box.width, box.height] = [box.top, box.left, box.height, box.width]
  }
  const body = steps.length ? `<g transform="${steps.join(' ')}">${icon.body}</g>` : icon.body
  return { body, viewBox: `${box.left} ${box.top} ${box.width} ${box.height}` }
}

function resolveInSet(set: IconifyJSON, name: string): IconData | null {
  const turn: Turn = { rotate: 0, hFlip: false, vFlip: false }
  const sizes: Partial<IconifyIcon> = {}
  const seen = new Set<string>()
  let current = name
  while (!set.icons[current]) {
    const alias: IconifyAlias | undefined = set.aliases?.[current]
    if (!alias || seen.has(current)) {
      return null
    }
    seen.add(current)
    turn.rotate += alias.rotate ?? 0
    turn.hFlip = turn.hFlip !== Boolean(alias.hFlip)
    turn.vFlip = turn.vFlip !== Boolean(alias.vFlip)
    for (const key of ['width', 'height', 'left', 'top'] as const) {
      sizes[key] ??= alias[key]
    }
    current = alias.parent
  }
  const own = set.icons[current] as IconifyIcon
  const icon: IconifyIcon = { width: set.width, height: set.height, ...own, ...Object.fromEntries(Object.entries(sizes).filter(([, value]) => value !== undefined)) }
  const turned = { rotate: turn.rotate + ((own as IconifyAlias).rotate ?? 0), hFlip: turn.hFlip !== Boolean((own as IconifyAlias).hFlip), vFlip: turn.vFlip !== Boolean((own as IconifyAlias).vFlip) }
  return turnedIcon(icon, turned)
}

function resolveIn(source: IconCollection, name: string): IconData | null {
  if (isIconSet(source)) {
    return resolveInSet(source, name)
  }
  const icon = Object.hasOwn(source, name) ? source[name] : undefined
  return icon ? normalizeIcon(icon) : null
}

function addCollection(store: IconStore, prefix: string, icons: IconCollection): void {
  const entry = prefixOf(store, prefix)
  entry.sources.unshift(icons)
  entry.cache.clear()
  entry.revision.value++
}

export function lookupIn(store: IconStore, prefix: string, name: string): IconData | null {
  const entry = prefixOf(store, prefix)
  void entry.revision.value
  if (entry.cache.has(name)) {
    return entry.cache.get(name) as IconData | null
  }
  let found: IconData | null = null
  for (const source of entry.sources) {
    found = resolveIn(source, name)
    if (found) {
      break
    }
  }
  entry.cache.set(name, found)
  return found
}

export function registerIconCollection(prefix: string, icons: IconCollection, store: IconStore = shared): void {
  addCollection(store, prefix, icons)
}

export function lookupIcon(prefix: string, name: string, store?: IconStore): IconData | null {
  return (store && lookupIn(store, prefix, name)) || lookupIn(shared, prefix, name)
}

type RemoteState = 'waiting' | 'ready' | 'missing' | 'failed'

interface RemoteEntry {
  state: RemoteState
  icon: ShallowRef<IconData | null>
  at: number
  control?: AbortController
}

const REMOTE_LIMIT = 256
const MISSING_FOR = 5 * 60 * 1000
const FAILED_FOR = 10 * 1000

const remote = new Map<string, RemoteEntry>()
let generation = 0

export function remoteState(endpoint: string, prefix: string, name: string): RemoteState | null {
  return remote.get(`${endpoint}/${prefix}/${name}`)?.state ?? null
}

export function resetIconRegistry(): void {
  generation++
  shared.prefixes.forEach(entry => entry.revision.value++)
  shared.prefixes.clear()
  remote.forEach(entry => entry.control?.abort())
  remote.clear()
}

export function reportBareIconName(name: string): void {
  warnOnce(`icon-name:${name}`, `Icon name "${name}" has no collection. Write it as "prefix:name", such as "lucide:trash-2".`)
}

export function reportMissingIcon(prefix: string, name: string): void {
  const full = `${prefix}:${name}`
  warnOnce(`icon:${full}`, `Icon "${full}" is not registered. Register its collection with registerIconCollection(), or turn on icons.fallbackToApi to load it from Iconify.`)
}

const due = (entry: RemoteEntry, now: number) => (entry.state === 'missing' && now - entry.at > MISSING_FOR) || (entry.state === 'failed' && now - entry.at > FAILED_FOR)

function keep(key: string, entry: RemoteEntry): void {
  remote.delete(key)
  remote.set(key, entry)
  while (remote.size > REMOTE_LIMIT) {
    const [oldest, old] = remote.entries().next().value as [string, RemoteEntry]
    old.control?.abort()
    remote.delete(oldest)
  }
}

export function loadRemoteIcon(endpoint: string, prefix: string, name: string): ShallowRef<IconData | null> {
  const key = `${endpoint}/${prefix}/${name}`
  const known = remote.get(key)
  const now = Date.now()
  if (known && !due(known, now)) {
    return known.icon
  }
  const entry: RemoteEntry = { state: 'waiting', icon: known?.icon ?? shallowRef<IconData | null>(null), at: now }
  keep(key, entry)
  if (!fetchableName(prefix, name)) {
    warnOnce(`icon-fetch:${prefix}:${name}`, `Icon "${prefix}:${name}" is not an Iconify name (lower case letters, digits and hyphens), so it is not fetched.`)
    entry.state = 'missing'
    return entry.icon
  }
  if (typeof fetch === 'undefined') {
    entry.state = 'failed'
    return entry.icon
  }
  const own = generation
  const control = new AbortController()
  entry.control = control
  fetch(`${key}.svg`, { signal: control.signal })
    .then(async (response) => {
      if (own !== generation) {
        return
      }
      if (!response.ok) {
        entry.state = response.status === 404 ? 'missing' : 'failed'
        return
      }
      const icon = parseSvg(await response.text())
      entry.icon.value = icon
      entry.state = icon ? 'ready' : 'missing'
    })
    .catch(() => {
      if (own === generation) {
        entry.state = 'failed'
      }
    })
    .finally(() => {
      entry.at = Date.now()
      entry.control = undefined
    })
  return entry.icon
}
