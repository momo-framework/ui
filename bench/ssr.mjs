import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { changeOf, summaryOf } from './numbers.mjs'
import { machine, save } from './report.mjs'

const { values: flags } = parseArgs({ options: { root: { type: 'string', default: '.' }, name: { type: 'string', default: 'ssr' }, compare: { type: 'string' } } })
if (process.env.NODE_ENV !== 'production') {
  console.error('Run it with NODE_ENV=production: the development build of Vue is several times slower.')
  process.exit(1)
}

const WARMUPS = 3
const SERIES = 3
const RUNS = 15

const kit = await import(pathToFileURL(resolve(flags.root, 'dist/index.js')).href)
const { Button, Calendar, DataTable, Select, Tree } = kit

const rowsOf = count => Array.from({ length: count }, (_, at) => ({ id: at, name: `Item ${at}`, count: at % 100 }))
const columns = [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'count', label: 'Count' }]
const thousand = rowsOf(1000)
const many = rowsOf(10_000)
const options = many.map(({ id, name }) => ({ value: id, label: name }))
const nodes = many.map(({ id, name }) => ({ id: String(id), label: name }))

const SCENES = {
  '100 buttons': { draw: () => h('div', Array.from({ length: 100 }, (_, at) => h(Button, { key: at }, () => `Button ${at}`))), least: 10_000, has: 'Button 99' },
  'table, 1,000 rows': { draw: () => h(DataTable, { columns, rows: thousand }), least: 300_000, has: 'Item 999' },
  'table, 1,000 rows, virtual': { draw: () => h(DataTable, { columns, rows: thousand, virtual: true, height: '30rem' }), least: 3000, has: 'Item 1' },
  'table, 10,000 rows': { draw: () => h(DataTable, { columns, rows: many }), least: 3_000_000, has: 'Item 9999' },
  'table, 10,000 rows, virtual': { draw: () => h(DataTable, { columns, rows: many, virtual: true, height: '30rem' }), least: 3000, has: 'Item 1' },
  'calendar': { draw: () => h(Calendar, { modelValue: '2026-01-31' }), least: 3000, has: '31' },
  'select, 10,000 options': { draw: () => h(Select, { 'modelValue': 9999, options, 'virtual': true, 'aria-label': 'Item' }), least: 200, has: 'Item 9999' },
  'tree, 10,000 nodes, virtual': { draw: () => h(Tree, { nodes, 'virtual': true, 'aria-label': 'Items' }), least: 1000, has: 'Item 1' },
}

async function render({ draw }) {
  const app = createSSRApp({ render: draw })
  const started = performance.now()
  const html = await renderToString(app)
  return { html, time: performance.now() - started }
}

const problems = []
for (const [name, scene] of Object.entries(SCENES)) {
  const { html } = await render(scene)
  scene.length = html.length
  if (html.length < scene.least || !html.includes(scene.has)) {
    problems.push(`${name}: ${html.length} characters, at least ${scene.least} with "${scene.has}" were expected`)
  }
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

const times = Object.fromEntries(Object.keys(SCENES).map(name => [name, []]))
for (let series = 0; series < SERIES; series++) {
  for (const [name, scene] of Object.entries(SCENES)) {
    for (let run = 0; run < WARMUPS + RUNS; run++) {
      const { html, time } = await render(scene)
      if (html.length !== scene.length) {
        throw new Error(`${name}: the length changed from ${scene.length} to ${html.length}`)
      }
      if (run >= WARMUPS) {
        times[name].push(time)
      }
    }
  }
}

const results = Object.fromEntries(Object.entries(times).map(([name, values]) => [name, { ...summaryOf(values), characters: SCENES[name].length }]))
const report = { ...machine(flags.root), warmups: WARMUPS, series: SERIES, runs: RUNS, results }
console.log(`${report.version}${report.sha ? ` at ${report.sha}` : ''}, Node ${report.node}, Vue ${report.vue}, ${report.cpu}`)
if (flags.compare) {
  const before = JSON.parse(readFileSync(join(flags.compare), 'utf8'))
  console.log(`compared with ${before.version}\n${changeOf(before.results, results).join('\n')}`)
}
else {
  console.table(results)
}
save(flags.name, report)
