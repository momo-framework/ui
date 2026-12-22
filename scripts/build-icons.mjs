import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getIconData, iconToSVG } from '@iconify/utils'

const root = fileURLToPath(new URL('..', import.meta.url))
const src = join(root, 'src')
const glyphsFile = join(src, 'icons', 'glyphs.ts')
const lucideFile = join(src, 'icons', 'lucide.ts')
const check = process.argv.includes('--check')

const walk = dir => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name)
  return statSync(path).isDirectory() ? walk(path) : [path]
})

const fail = (message) => {
  console.error(`build-icons: ${message}`)
  process.exit(1)
}

export const camel = name => name.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase())

export function camelIndex(names) {
  const byCamel = new Map()
  const clashes = []
  for (const name of names) {
    const key = camel(name)
    const known = byCamel.get(key)
    if (known !== undefined && known !== name) {
      clashes.push(`${known} and ${name} are both ${key}`)
    }
    byCamel.set(key, known ?? name)
  }
  return { byCamel, clashes }
}

const lineOf = (text, at) => text.slice(0, at).split('\n').length

export function usesOf(file, text) {
  const used = new Set()
  const dynamic = []
  for (const match of text.matchAll(/\bICON\.([a-zA-Z_$][\w$]*)/g)) {
    used.add(match[1])
  }
  for (const match of text.matchAll(/\bICON\s*\[\s*(['"`])([^'"`]+)\1\s*\]/g)) {
    used.add(match[2])
  }
  for (const match of text.matchAll(/\bICON\s*\[(?!\s*['"`][^'"`]+['"`]\s*\])/g)) {
    dynamic.push(`${file}:${lineOf(text, match.index)}`)
  }
  for (const match of text.matchAll(/\{([^{}]*)\}\s*=\s*ICON\b/g)) {
    for (const part of match[1].split(',')) {
      const key = part.split(':')[0].trim()
      if (/^[a-zA-Z_$][\w$]*$/.test(key)) {
        used.add(key)
      }
      else if (key) {
        dynamic.push(`${file}:${lineOf(text, match.index)}`)
      }
    }
  }
  return { used, dynamic }
}

function build() {
  const collection = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('@iconify-json/lucide/icons.json'), 'utf8'))
  const { byCamel, clashes } = camelIndex(Object.keys({ ...collection.icons, ...collection.aliases }))
  const sources = walk(src).filter(path => /\.(ts|vue)$/.test(path) && path !== glyphsFile && path !== lucideFile)
  const used = new Set()
  const dynamic = []
  for (const path of sources) {
    const found = usesOf(relative(root, path), readFileSync(path, 'utf8'))
    found.used.forEach(key => used.add(key))
    dynamic.push(...found.dynamic)
  }
  if (dynamic.length > 0) {
    fail(`ICON is read by a key known only at run time, write ICON.name instead: ${dynamic.join(', ')}`)
  }
  const relevant = clashes.filter(clash => [...used].some(key => clash.endsWith(` ${key}`)))
  if (relevant.length > 0) {
    fail(`two lucide names give one key: ${relevant.join('; ')}`)
  }
  const missing = [...used].filter(key => !byCamel.has(key))
  if (missing.length > 0) {
    fail(`not in lucide: ${missing.map(key => `ICON.${key}`).join(', ')}`)
  }

  const glyphs = [...used].sort().map((key) => {
    const name = byCamel.get(key)
    const { attributes, body } = iconToSVG(getIconData(collection, name), { height: 'none' })
    if (/['\\\n]/.test(body)) {
      throw new Error(`build-icons: lucide:${name} has a quote, a backslash or a line break in its body`)
    }
    return { key, name, body, viewBox: attributes.viewBox, local: `glyph${key[0].toUpperCase()}${key.slice(1)}` }
  })

  const glyphsText = [
    `import type { IconData } from './types.ts'`,
    '',
    ...glyphs.flatMap(({ local, body, viewBox }) => [`const ${local}: IconData = {`, `  viewBox: '${viewBox}',`, `  body: '${body}',`, '}', '']),
    'export {',
    ...glyphs.map(({ key, local }) => `  ${local} as ${key},`),
    '}',
    '',
  ].join('\n')

  const lucideText = [
    `import * as ICON from './glyphs.ts'`,
    `import type { IconData } from './types.ts'`,
    '',
    'export type IconName = keyof typeof ICON',
    '',
    'export const LUCIDE: Record<string, IconData> = {',
    ...glyphs.map(({ key, name }) => `  '${name}': ICON.${key},`),
    '}',
    '',
  ].join('\n')

  return { count: glyphs.length, files: [[glyphsFile, glyphsText], [lucideFile, lucideText]] }
}

const read = (path) => {
  try {
    return readFileSync(path, 'utf8')
  }
  catch {
    return ''
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { count, files } = build()
  const stale = files.filter(([path, text]) => read(path) !== text).map(([path]) => relative(root, path))
  if (check) {
    if (stale.length > 0) {
      fail(`${stale.join(', ')} out of date with the sources, run pnpm icons:build`)
    }
    console.log(`build-icons: ${count} glyphs, up to date`)
  }
  else {
    files.forEach(([path, text]) => writeFileSync(path, text))
    console.log(`build-icons: wrote ${count} glyphs`)
  }
}
