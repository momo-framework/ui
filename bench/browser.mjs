import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { summaryOf } from './numbers.mjs'
import { machine, save } from './report.mjs'

const { values: flags } = parseArgs({ options: { only: { type: 'string', default: 'open,input,scroll,leaks' }, slow: { type: 'string', default: '4' }, runs: { type: 'string', default: '30' }, cycles: { type: 'string', default: '100' }, name: { type: 'string', default: 'browser' } } })
const only = flags.only.split(',')
const runs = Number(flags.runs)
const cycles = Number(flags.cycles)
const root = fileURLToPath(new URL('./app', import.meta.url))
const outDir = resolve('.bench/app')
const traces = resolve('.bench/traces')
const EXTENSIONS = ['charts', 'maps', 'media']
mkdirSync(traces, { recursive: true })

const missing = EXTENSIONS.filter(name => !existsSync(resolve('..', name, 'dist/index.js')))
const lenis = resolve('../motion/node_modules/lenis')
const alias = [
  ...EXTENSIONS.filter(name => !missing.includes(name)).map(name => ({ find: new RegExp(`^@momo-framework/${name}$`), replacement: resolve('..', name, 'dist/index.js') })),
  ...Object.entries({ '': 'dist/index.js', '/styles.css': 'dist/styles.css' }).map(([entry, file]) => ({ find: new RegExp(`^@momo-framework/ui${entry}$`), replacement: resolve(file) })),
  { find: /^@momo-framework\/(themes|motion)(\/.*)?$/, replacement: `${resolve('node_modules/@momo-framework')}/$1$2` },
  { find: /^maplibre-gl\/(.*)$/, replacement: `${resolve('../maps/node_modules/maplibre-gl')}/$1` },
  { find: /^vue$/, replacement: createRequire(resolve('package.json')).resolve('vue/dist/vue.runtime.esm-bundler.js') },
  ...(existsSync(lenis) ? [{ find: /^lenis$/, replacement: join(lenis, 'dist/lenis.mjs') }] : []),
]
const { pathname: themes } = new URL(import.meta.resolve('@momo-framework/themes'))
const { pathname: motion } = new URL(import.meta.resolve('@momo-framework/motion'))
const entries = [
  { find: /^@momo-framework\/themes$/, replacement: themes },
  { find: /^@momo-framework\/motion$/, replacement: motion },
  ...['gsap', 'smooth'].map(entry => ({ find: new RegExp(`^@momo-framework/motion/${entry}$`), replacement: motion.replace(/index\.js$/, `${entry}.js`) })),
]

await build({ root, logLevel: 'warn', resolve: { alias: [...entries, ...alias], dedupe: ['vue'] }, build: { outDir, emptyOutDir: true, manifest: true, chunkSizeWarningLimit: 5000, rollupOptions: { external: missing.map(name => `@momo-framework/${name}`), output: { manualChunks: id => (/\/@vue\/|\/vue\/dist\//.test(id) ? 'vue' : undefined) } } } })
const server = await preview({ root, logLevel: 'warn', build: { outDir }, preview: { port: 4174, strictPort: true, host: '127.0.0.1' } })
const url = (scene, part = '') => `http://127.0.0.1:4174/?scene=${scene}&part=${part}`
const browser = await chromium.launch({ args: ['--js-flags=--expose-gc', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] })
const results = {}

async function pageOf(scene, part, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(url(scene, part))
  await page.locator('html[data-ready]').waitFor({ state: 'attached' })
  return { context, page, errors, cdp: await context.newCDPSession(page) }
}

const idle = page => page.evaluate(() => new Promise(done => requestIdleCallback(() => setTimeout(done, 200), { timeout: 5000 })))
const kilobytes = bytes => Math.round(bytes / 102.4) / 10

async function measureOpen() {
  const har = join(traces, 'open.har')
  const context = await browser.newContext({ recordHar: { path: har } })
  const page = await context.newPage()
  const stages = {}
  const files = []
  let stage = 'page'
  page.on('response', (response) => {
    const name = basename(new URL(response.url()).pathname)
    if (/\.(js|css|woff2)$/.test(name)) {
      files.push({ stage, name })
    }
  })
  await page.goto(url('open'))
  await page.locator('html[data-ready]').waitFor({ state: 'attached' })
  stage = 'idle'
  await idle(page)
  stage = 'dialog'
  await page.locator('#dialog').click()
  await page.getByRole('dialog').waitFor()
  await idle(page)
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  stage = 'smooth'
  await page.locator('#smooth').click()
  await page.locator('html[data-smooth]').waitFor({ state: 'attached' })
  await idle(page)
  await context.close()

  const manifest = JSON.parse(readFileSync(join(outDir, '.vite/manifest.json'), 'utf8'))
  const weigh = name => gzipSync(readFileSync(join(outDir, 'assets', name))).length
  for (const { stage: at, name } of files) {
    (stages[at] ??= []).push({ name, gzip: kilobytes(weigh(name)) })
  }
  const loaded = new Set(files.map(({ name }) => name))
  const unused = [...new Set(Object.values(manifest).map(({ file }) => basename(file)))].filter(name => name.endsWith('.js') && !loaded.has(name))
  const preloads = [...readFileSync(join(outDir, 'index.html'), 'utf8').matchAll(/modulepreload[^>]*href="([^"]+)"/g)].map(([, href]) => basename(href))
  results.open = {
    har: 'traces/open.har',
    preloads,
    stages: Object.fromEntries(Object.entries(stages).map(([name, list]) => [name, { gzip: Math.round(list.reduce((sum, file) => sum + file.gzip, 0) * 10) / 10, files: list }])),
    unused: unused.map(name => ({ name, gzip: kilobytes(weigh(name)) })),
  }
  for (const [name, { gzip, files: list }] of Object.entries(results.open.stages)) {
    console.log(`${name}: ${gzip} KB gzip, ${list.map(file => `${file.name} ${file.gzip}`).join(', ')}`)
  }
  console.log(`never asked for: ${unused.length} files`)
}

const watchPaint = page => page.evaluate(() => {
  window.painted = []
  for (const type of ['keydown', 'click']) {
    window.addEventListener(type, (event) => {
      const started = event.timeStamp
      requestAnimationFrame(() => {
        const { port1, port2 } = new MessageChannel()
        port1.onmessage = () => window.painted.push(performance.now() - started)
        port2.postMessage(0)
      })
    }, { capture: true })
  }
})

const INPUTS = {
  select: {
    before: async (page) => {
      await page.getByRole('combobox', { name: 'Address' }).click()
      await page.getByRole('searchbox').or(page.locator('.m-select-popup input')).first().focus()
    },
    act: page => page.keyboard.press('1'),
    after: page => page.keyboard.press('Backspace'),
  },
  dialog: {
    act: page => page.locator('#dialog').click(),
    after: async (page) => {
      await page.getByRole('dialog').waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
    },
  },
  table: { act: page => page.getByRole('columnheader', { name: 'Name' }).getByRole('button').click() },
}

async function measureInput() {
  results.input = {}
  for (const [part, { before, act, after }] of Object.entries(INPUTS)) {
    const { context, page, errors, cdp } = await pageOf('input', part)
    await idle(page)
    await before?.(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flags.slow) })
    await cdp.send('Profiler.enable')
    await watchPaint(page)
    const times = []
    let slowest = 0
    for (let run = 0; run < runs; run++) {
      await page.evaluate(() => (window.painted.length = 0))
      await cdp.send('Profiler.start')
      await act(page)
      await page.waitForFunction(() => window.painted.length > 0)
      const time = await page.evaluate(() => window.painted[0])
      const { profile } = await cdp.send('Profiler.stop')
      times.push(time)
      if (time > slowest) {
        slowest = time
        writeFileSync(join(traces, `${part}.cpuprofile`), JSON.stringify(profile))
      }
      await after?.(page)
      await idle(page)
    }
    if (errors.length) {
      throw new Error(errors.join('\n'))
    }
    results.input[part] = { ...summaryOf(times), slowdown: Number(flags.slow), profile: `traces/${part}.cpuprofile` }
    await context.close()
  }
  console.table(results.input)
}

const SCROLLERS = { table: '.m-table', tree: '.m-tree', select: '.m-select-popup [role="listbox"]' }

async function measureScroll() {
  results.scroll = {}
  for (const [part, selector] of Object.entries(SCROLLERS)) {
    const { context, page, errors, cdp } = await pageOf('scroll', part)
    if (part === 'select') {
      await page.getByRole('combobox').click()
    }
    await page.locator(selector).first().waitFor()
    await idle(page)
    await cdp.send('Performance.enable')
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]))
    const before = await metrics()
    const seen = await page.evaluate(async (target) => {
      const found = document.querySelector(target)
      const scroller = [found, ...found.querySelectorAll('*'), found.parentElement].find(element => element.scrollHeight > element.clientHeight * 2 && getComputedStyle(element).overflowY !== 'visible')
      const frames = []
      let nodes = 0
      let last = await new Promise(requestAnimationFrame)
      const full = scroller.scrollHeight - scroller.clientHeight
      const pace = [...Array.from({ length: 180 }, () => 120), ...Array.from({ length: 120 }, () => full / 120)]
      for (const step of pace) {
        scroller.scrollTop += step
        const now = await new Promise(requestAnimationFrame)
        frames.push(now - last)
        last = now
        nodes = Math.max(nodes, document.querySelectorAll('*').length)
      }
      scroller.scrollTop = scroller.scrollHeight
      await new Promise(done => setTimeout(done, 300))
      return { frames, nodes, end: scroller.textContent.includes('Record 99999') }
    }, selector)
    const after = await metrics()
    if (errors.length || !seen.end) {
      throw new Error(`${part}: ${errors.join('\n') || 'the last record is not in view after the scroll'}`)
    }
    const budget = 1000 / 60
    const dropped = seen.frames.reduce((sum, time) => sum + Math.max(0, Math.round(time / budget) - 1), 0)
    results.scroll[part] = {
      ...summaryOf(seen.frames),
      dropped: `${Math.round(dropped / (seen.frames.length + dropped) * 1000) / 10}%`,
      nodes: seen.nodes,
      layoutPerFrame: Math.round((after.LayoutDuration - before.LayoutDuration) * 1000 / seen.frames.length * 100) / 100,
    }
    await context.close()
  }
  console.table(results.scroll)
}

async function measureLeaks() {
  results.leaks = {}
  for (const part of ['dialog', ...(missing.includes('charts') ? [] : ['chart']), ...(missing.includes('maps') ? [] : ['map']), ...(missing.includes('media') ? [] : ['image'])]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await context.newPage()
    await page.addInitScript(() => {
      const held = { timers: new Set(), urls: new Set() }
      window.held = held
      const { setInterval: every, clearInterval: stop } = window
      window.setInterval = (...args) => {
        const id = every(...args)
        held.timers.add(id)
        return id
      }
      window.clearInterval = (id) => {
        held.timers.delete(id)
        stop(id)
      }
      const { createObjectURL, revokeObjectURL } = URL
      URL.createObjectURL = (blob) => {
        const address = createObjectURL.call(URL, blob)
        held.urls.add(address)
        return address
      }
      URL.revokeObjectURL = (address) => {
        held.urls.delete(address)
        revokeObjectURL.call(URL, address)
      }
    })
    await page.route('**/quiet.pmtiles', async (route) => {
      await new Promise(done => setTimeout(done, 100))
      await route.fulfill({ status: 404 }).catch(() => {})
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url('leaks', part))
    await page.locator('html[data-ready]').waitFor({ state: 'attached' })
    const cdp = await context.newCDPSession(page)
    await cdp.send('Performance.enable')
    const weigh = async () => {
      await page.evaluate(() => new Promise(done => setTimeout(done, 500)))
      for (let pass = 0; pass < 3; pass++) {
        await cdp.send('HeapProfiler.collectGarbage')
      }
      const { metrics } = await cdp.send('Performance.getMetrics')
      const of = name => metrics.find(metric => metric.name === name).value
      const held = await page.evaluate(() => ({ timers: window.held.timers.size, urls: window.held.urls.size }))
      return { nodes: of('Nodes'), listeners: of('JSEventListeners'), heap: kilobytes(of('JSHeapUsedSize')), ...held }
    }
    for (let warm = 0; warm < 5; warm++) {
      await page.evaluate(() => window.cycle())
    }
    const first = await weigh()
    for (let cycle = 0; cycle < cycles; cycle++) {
      await page.evaluate(() => window.cycle())
    }
    const last = await weigh()
    if (errors.length) {
      throw new Error(`${part}: ${errors[0]}`)
    }
    results.leaks[part] = Object.fromEntries(Object.keys(first).map(name => [name, `${first[name]} → ${last[name]}`]))
    await context.close()
  }
  console.table(results.leaks)
}

try {
  for (const [name, measure] of Object.entries({ open: measureOpen, input: measureInput, scroll: measureScroll, leaks: measureLeaks })) {
    if (only.includes(name)) {
      console.log(`\n${name}`)
      await measure()
    }
  }
}
finally {
  await browser.close()
  await server.close()
}
save(flags.name, { ...machine(), browser: browser.version(), slowdown: Number(flags.slow), cycles, results })
