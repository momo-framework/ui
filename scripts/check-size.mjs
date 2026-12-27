import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { stylesFor } from '../bin/styles/index.mjs'
import { compare, heavyParts, overLimit } from './sizes.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const baseline = join(root, 'scripts', 'sizes.json')
const update = process.argv.includes('--update')

const KB = 1024
const COMPONENT_LIMIT = 7.5 * KB
const POINTS = {
  'glyph': { code: `export { x } from './icons.js'`, limit: 300 },
  'Text': { code: `export { Text } from './index.js'`, limit: 7.5 * KB },
  'Button': { code: `export { Button } from './index.js'`, limit: 13 * KB },
  'Dialog': { code: `export { Dialog } from './index.js'`, limit: 18 * KB },
  'DataTable': { code: `export { DataTable } from './index.js'`, limit: 30 * KB },
  'plugin': { code: `export { default } from './index.js'`, limit: 14 * KB },
  'parseDate': { code: `export { parseDate } from './dates.js'`, limit: 1.5 * KB },
  'full install': { code: `export { default } from './all.js'`, limit: 97 * KB },
}

const gzip = content => gzipSync(content, { level: 9 }).length

async function measure(code) {
  const id = '\0momo-size-point'
  const output = await build({
    configFile: false,
    root,
    logLevel: 'error',
    plugins: [{ name: 'point', enforce: 'pre', resolveId: (source, from) => (/\bmomo-point$/.test(source) ? id : from === id ? join(dist, source) : null), load: at => (at === id ? code : null) }],
    build: { write: false, minify: true, lib: { entry: 'momo-point', formats: ['es'], fileName: 'point' }, rollupOptions: { external: ['vue', /^@momo-framework\/(?:themes|motion)/] } },
  })
  const chunks = [output].flat().flatMap(result => result.output).filter(part => part.type === 'chunk')
  const modules = {}
  for (const [path, { renderedLength }] of chunks.flatMap(chunk => Object.entries(chunk.modules))) {
    if (path !== id && renderedLength > 0) {
      modules[relative(dist, path)] = renderedLength
    }
  }
  return { gzip: gzip(chunks.map(chunk => chunk.code).join('')), modules }
}

const now = Object.fromEntries(await Promise.all(Object.entries(POINTS).map(async ([name, { code }]) => [name, await measure(code)])))
now['styles of Button'] = { gzip: gzip(stylesFor(['Button'])), modules: {} }
now['styles.css'] = { gzip: gzip(readFileSync(join(dist, 'styles.css'))), modules: {} }
const limits = { ...Object.fromEntries(Object.entries(POINTS).map(([name, { limit }]) => [name, limit])), 'styles of Button': 4 * KB, 'styles.css': 23.5 * KB }

if (update) {
  writeFileSync(baseline, `${JSON.stringify(now, null, 2)}\n`)
  console.log('check-size: wrote scripts/sizes.json')
}

const before = existsSync(baseline) ? JSON.parse(readFileSync(baseline, 'utf8')) : {}
const lines = compare(before, now, limits)
const parts = readdirSync(join(dist, 'components')).filter(name => name.endsWith('.js')).map(name => [`components/${name}`, gzip(readFileSync(join(dist, 'components', name)))])
const heavy = heavyParts(parts, COMPONENT_LIMIT)
const failures = [...overLimit(now, limits), ...heavy]
if (heavy.length === 0) {
  lines.push(`components: ${parts.length} modules, each under ${COMPONENT_LIMIT} B gzip`)
}

console.log(lines.join('\n'))
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\`\`\`\n${lines.join('\n')}\n\`\`\`\n`)
}
if (failures.length > 0) {
  console.error(failures.join('\n'))
  console.error('Over the limit: keep the weight in the component that needs it, or raise the limit in scripts/check-size.mjs with the reason in the commit.')
  process.exit(1)
}
