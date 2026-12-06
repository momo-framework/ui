import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getIconData, iconToSVG } from '@iconify/utils'

const root = fileURLToPath(new URL('..', import.meta.url))
const src = join(root, 'src')
const target = join(src, 'icons', 'lucide.ts')
const check = process.argv.includes('--check')

const walk = dir => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name)
  return statSync(path).isDirectory() ? walk(path) : [path]
})

const camel = name => name.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase())

const collection = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('@iconify-json/lucide/icons.json'), 'utf8'))
const byCamel = new Map(Object.keys({ ...collection.icons, ...collection.aliases }).map(name => [camel(name), name]))

const sources = walk(src).filter(path => /\.(ts|vue)$/.test(path) && path !== target)
const used = new Set(sources.flatMap(path => [...readFileSync(path, 'utf8').matchAll(/\bICON\.([a-zA-Z][a-zA-Z0-9]*)\b/g)].map(match => match[1])))

const missing = [...used].filter(key => !byCamel.has(key))
if (missing.length > 0) {
  console.error(`build-icons: not in lucide: ${missing.map(key => `ICON.${key}`).join(', ')}`)
  process.exit(1)
}

const keys = [...used].sort()
const glyphs = keys.map((key) => {
  const name = byCamel.get(key)
  const { attributes, body } = iconToSVG(getIconData(collection, name), { height: 'none' })
  if (/['\\\n]/.test(body)) {
    throw new Error(`build-icons: lucide:${name} has a quote, a backslash or a line break in its body`)
  }
  return { key, name, body, viewBox: attributes.viewBox }
})

const output = [
  `import type { IconData } from './types.ts'`,
  '',
  'export const ICON = {',
  ...glyphs.flatMap(({ key, body, viewBox }) => [`  ${key}: {`, `    viewBox: '${viewBox}',`, `    body: '${body}',`, '  },']),
  '} as const satisfies Record<string, IconData>',
  '',
  'export type IconName = keyof typeof ICON',
  '',
  'export const LUCIDE: Record<string, IconData> = {',
  ...glyphs.map(({ key, name }) => `  '${name}': ICON.${key},`),
  '}',
  '',
].join('\n')

const file = relative(root, target)
let current = ''
try {
  current = readFileSync(target, 'utf8')
}
catch {
  current = ''
}

if (check) {
  if (current !== output) {
    console.error(`build-icons: ${file} is out of date with the sources, run pnpm icons:build`)
    process.exit(1)
  }
  console.log(`build-icons: ${glyphs.length} glyphs, ${file} is up to date`)
}
else {
  writeFileSync(target, output)
  console.log(`build-icons: wrote ${glyphs.length} glyphs to ${file}`)
}
