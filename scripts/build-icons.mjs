import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getIconData, iconToSVG } from '@iconify/utils'
import { camelIndex, usesOf } from './icon-uses.mjs'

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
