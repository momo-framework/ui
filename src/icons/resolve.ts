import type { IconData, IconifyIcon, IconProp, IconSource } from './types.ts'

export function normalizeIcon(icon: IconData | IconifyIcon): IconData {
  if ('viewBox' in icon && typeof icon.viewBox === 'string') {
    return { body: icon.body, viewBox: icon.viewBox }
  }
  const { body, width = 24, height = 24, left = 0, top = 0 } = icon as IconifyIcon
  return { body, viewBox: `${left} ${top} ${width} ${height}` }
}

export function isIconData(source: unknown): source is IconData | IconifyIcon {
  return typeof source === 'object' && source !== null && typeof (source as { body?: unknown }).body === 'string'
}

export function isIconProp(source: IconSource): source is IconProp {
  return typeof source === 'string' || isIconData(source)
}

export function parseIconName(name: string): [prefix: string, icon: string] | null {
  const at = name.indexOf(':')
  if (at <= 0 || at === name.length - 1) {
    return null
  }
  return [name.slice(0, at), name.slice(at + 1)]
}

export function parseSvg(svg: string): IconData | null {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1]
  const body = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(svg)?.[1]
  return viewBox && body !== undefined ? { viewBox, body } : null
}
