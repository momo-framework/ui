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

const ICONIFY_PART = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function fetchableName(prefix: string, name: string): boolean {
  return ICONIFY_PART.test(prefix) && ICONIFY_PART.test(name)
}

const ELEMENTS = new Set(['g', 'path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect', 'defs', 'clippath', 'mask', 'lineargradient', 'radialgradient', 'stop', 'use', 'symbol', 'title', 'desc'])

const ATTRIBUTES = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'width', 'height', 'points', 'pathlength', 'fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'clip-path', 'mask', 'opacity', 'transform', 'id', 'offset', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'stop-color', 'stop-opacity', 'gradientunits', 'gradienttransform', 'spreadmethod', 'fx', 'fy', 'viewbox', 'href', 'xlink:href', 'maskunits', 'maskcontentunits', 'clippathunits', 'vector-effect', 'shape-rendering'])

const safeValue = (name: string, value: string) => {
  if (name === 'href' || name === 'xlink:href') {
    return value.startsWith('#')
  }
  return !/url\(\s*(?!['"]?#)/i.test(value) && !/javascript:|expression\(/i.test(value)
}

function clean(root: Element): boolean {
  for (const element of root.querySelectorAll('*')) {
    if (!ELEMENTS.has(element.tagName.toLowerCase())) {
      return false
    }
    for (const attribute of element.attributes) {
      if (!ATTRIBUTES.has(attribute.name.toLowerCase()) || !safeValue(attribute.name.toLowerCase(), attribute.value)) {
        return false
      }
    }
  }
  return true
}

export function parseSvg(svg: string): IconData | null {
  if (typeof DOMParser === 'undefined') {
    return null
  }
  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
  if (root.tagName.toLowerCase() !== 'svg' || root.querySelector('parsererror') || !clean(root)) {
    return null
  }
  const width = Number.parseFloat(root.getAttribute('width') ?? '')
  const height = Number.parseFloat(root.getAttribute('height') ?? '')
  const viewBox = root.getAttribute('viewBox')?.trim() || (width > 0 && height > 0 ? `0 0 ${width} ${height}` : '0 0 24 24')
  return { viewBox, body: root.innerHTML.replaceAll(' xmlns="http://www.w3.org/2000/svg"', '').trim() }
}
