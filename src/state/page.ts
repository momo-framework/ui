import type { MomoUIConfig } from '../config.ts'
import { whenGone } from './kit.ts'

const STYLE_ID = 'momo-tokens'

export interface PageLook {
  css?: string
  preset?: string
  reset?: string
  dir?: string
  lang?: string
}

type Key = keyof PageLook

const root = () => document.documentElement
const sheet = () => document.getElementById(STYLE_ID)

const data = (name: string) => ({
  read: () => root().dataset[name],
  write: (value: string | undefined) => (value === undefined ? void Reflect.deleteProperty(root().dataset, name) : void (root().dataset[name] = value)),
})

const attribute = (name: string) => ({
  read: () => root().getAttribute(name) ?? undefined,
  write: (value: string | undefined) => (value === undefined ? root().removeAttribute(name) : root().setAttribute(name, value)),
})

const css = {
  read: () => sheet()?.textContent ?? undefined,
  write: (value: string | undefined) => {
    if (value === undefined) {
      sheet()?.remove()
      return
    }
    const known = sheet()
    if (known) {
      known.textContent = value
      return
    }
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = value
    document.head.append(style)
  },
}

const PLACES = { css, preset: data('preset'), reset: data('mReset'), dir: attribute('dir'), lang: attribute('lang') }

const looks = new Map<MomoUIConfig, PageLook>()
const host = new Map<Key, string | undefined>()
const shown = new Map<Key, string | undefined>()

function show(key: Key): void {
  const place = PLACES[key]
  const top = [...looks.values()].reverse().find(look => look[key] !== undefined)
  if (top) {
    if (place.read() !== top[key]) {
      place.write(top[key])
    }
    shown.set(key, top[key])
    return
  }
  if (place.read() === shown.get(key)) {
    place.write(host.get(key))
  }
  host.delete(key)
  shown.delete(key)
}

function lookOf(config: MomoUIConfig): PageLook {
  const known = looks.get(config)
  if (known) {
    return known
  }
  const look: PageLook = {}
  looks.set(config, look)
  whenGone(config, () => {
    looks.delete(config)
    for (const key of Object.keys(look) as Key[]) {
      show(key)
    }
  })
  return look
}

export function paintPage(config: MomoUIConfig, change: PageLook): void {
  if (typeof document === 'undefined') {
    return
  }
  const look = lookOf(config)
  for (const key of Object.keys(change) as Key[]) {
    if (!host.has(key)) {
      host.set(key, PLACES[key].read())
    }
    look[key] = change[key]
    show(key)
  }
}
