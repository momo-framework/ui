import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const CORE_BUDGET = 36 * 1024
const COMPONENT_BUDGET = 6.5 * 1024
const STYLES_BUDGET = 23 * 1024

const dist = fileURLToPath(new URL('../dist', import.meta.url))

const walk = dir => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name)
  return statSync(path).isDirectory() ? walk(path) : [path]
})

const gzip = file => gzipSync(readFileSync(file), { level: 9 }).length
const kb = size => `${(size / 1024).toFixed(1)} KB`

const scripts = walk(dist).filter(file => file.endsWith('.js'))
const components = scripts.filter(file => relative(dist, file).startsWith('components/'))
const core = scripts.filter(file => !components.includes(file)).reduce((sum, file) => sum + gzip(file), 0)
const styles = gzip(join(dist, 'styles.css'))
const heavy = components.map(file => [relative(dist, file), gzip(file)]).filter(([, size]) => size > COMPONENT_BUDGET)

console.log(`core: ${kb(core)} gzip of ${kb(CORE_BUDGET)}`)
console.log(`styles.css: ${kb(styles)} gzip of ${kb(STYLES_BUDGET)}`)
console.log(`components: ${components.length} modules, each under ${kb(COMPONENT_BUDGET)}`)
for (const [file, size] of heavy) {
  console.error(`${file}: ${kb(size)} gzip`)
}

if (core > CORE_BUDGET || styles > STYLES_BUDGET || heavy.length > 0) {
  console.error('The kit is over its budget: keep the weight in the component that needs it, or raise the budget in scripts/check-size.mjs with the reason in the commit.')
  process.exit(1)
}
