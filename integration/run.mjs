import { execFileSync, spawn } from 'node:child_process'
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const here = fileURLToPath(new URL('.', import.meta.url))
const { values: flags } = parseArgs({
  options: {
    source: { type: 'string' },
    work: { type: 'string', default: join(here, '..', '.integration') },
    only: { type: 'string', default: 'vue,nuxt' },
    node: { type: 'string', default: process.execPath },
  },
})
const work = resolve(flags.work)
const packs = join(work, 'packs')
const { current, oldest } = JSON.parse(readFileSync(join(here, 'repos.json'), 'utf8'))
const EXTENSIONS = ['charts', 'maps', 'markdown', 'media', 'phone', 'qrcode']
const KIT = ['themes', 'motion', 'ui']
const PORT = 4173

const scoped = name => `@momo-framework/${name}`
const say = text => console.log(`\n== ${text}`)
const read = file => JSON.parse(readFileSync(file, 'utf8'))

function run(command, args, cwd) {
  try {
    return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, env: { ...process.env, CI: '1', NUXT_TELEMETRY_DISABLED: '1' } })
  }
  catch (error) {
    throw new Error(`${command} ${args.join(' ')} in ${cwd}\n${error.stdout ?? ''}\n${error.stderr ?? ''}`.trim())
  }
}

function overridesOf(archives) {
  const lines = Object.entries(archives).map(([name, file]) => `  '${scoped(name)}': 'file:${file}'`)
  return lines.length ? `\noverrides:\n${lines.join('\n')}\n` : ''
}

const root = join(here, '..')

function placeOf(repo) {
  if (!repo.sha) {
    return { url: pathToFileURL(root).href, sha: run('git', ['rev-parse', 'HEAD'], root).trim() }
  }
  return { url: flags.source ? pathToFileURL(resolve(flags.source, repo.folder)).href : `https://github.com/${repo.repository}.git`, sha: repo.sha }
}

function pack(repo, archives) {
  const { url, sha } = placeOf(repo)
  const ready = join(packs, `${repo.name}-${sha.slice(0, 12)}.tgz`)
  if (existsSync(ready)) {
    return ready
  }
  const folder = join(work, 'repos', repo.name)
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  run('git', ['init', '-q'], folder)
  run('git', ['fetch', '-q', '--depth', '1', url, sha], folder)
  run('git', ['checkout', '-q', 'FETCH_HEAD'], folder)
  appendFileSync(join(folder, 'pnpm-workspace.yaml'), overridesOf(archives))
  run('pnpm', ['install', '--no-frozen-lockfile', '--prefer-offline'], folder)
  run('pnpm', ['run', 'build'], folder)
  run('npm', ['pack', '--ignore-scripts', '--pack-destination', packs], folder)
  const { version } = read(join(folder, 'package.json'))
  copyFileSync(join(packs, `momo-framework-${repo.name}-${version}.tgz`), ready)
  rmSync(join(packs, `momo-framework-${repo.name}-${version}.tgz`))
  rmSync(folder, { recursive: true, force: true })
  console.log(`${repo.name} ${version} at ${sha.slice(0, 12)}`)
  return ready
}

function packAll(repos) {
  mkdirSync(packs, { recursive: true })
  const archives = {}
  for (const repo of repos) {
    archives[repo.name] = pack(repo, archives)
  }
  return archives
}

const TOOLS = {
  vue: { '@vitejs/plugin-vue': '^6.1.1', 'typescript': '^6.0.3', 'vite': '^8.0.0', 'vue': '^3.5.47', 'vue-tsc': '^3.1.8' },
  nuxt: { nuxt: '^4.7.1', vue: '^3.5.47' },
}

const files = archives => Object.fromEntries(Object.entries(archives).map(([name, file]) => [scoped(name), `file:${file}`]))
const latest = names => Object.fromEntries(names.map(name => [scoped(name), 'latest']))

function install(app, packages, archives, strict) {
  writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'integration', private: true, type: 'module', dependencies: { ...TOOLS[app.endsWith('nuxt') ? 'nuxt' : 'vue'], ...packages } }, null, 2))
  writeFileSync(join(app, 'pnpm-workspace.yaml'), [
    'autoInstallPeers: false',
    `strictPeerDependencies: ${strict}`,
    'minimumReleaseAgeExclude:',
    `  - '@momo-framework/*'`,
    'dangerouslyAllowAllBuilds: true',
    overridesOf(archives),
  ].join('\n'))
  rmSync(join(app, 'pnpm-lock.yaml'), { force: true })
  rmSync(join(app, 'node_modules'), { recursive: true, force: true })
  run('pnpm', ['install', '--no-frozen-lockfile', '--prefer-offline'], app)
}

function copiesOf(app, name) {
  const store = join(app, 'node_modules', '.pnpm')
  const places = readdirSync(store).map(entry => join(store, entry, 'node_modules', name)).filter(existsSync)
  return new Set(places.map(place => realpathSync(place)))
}

function checkOneCopy(app, names) {
  const doubled = names.map(name => [name, [...copiesOf(app, name)]]).filter(([, places]) => places.length !== 1)
  if (doubled.length) {
    throw new Error(`more than one copy, or none: ${JSON.stringify(doubled, null, 2)}`)
  }
}

const IMPORT = /import\s*\{([^}]+)\}\s*from\s*["'](@momo-framework\/(?:ui|themes|motion)[^"']*)["']/g

async function checkImports(app) {
  const lost = []
  for (const name of EXTENSIONS) {
    const dist = join(app, 'node_modules', scoped(name), 'dist')
    for (const file of readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter(path => path.endsWith('.js'))) {
      for (const [, list, from] of readFileSync(join(dist, file), 'utf8').matchAll(IMPORT)) {
        const entry = run(flags.node, ['--input-type=module', '-e', `console.log(JSON.stringify(Object.keys(await import('${from}'))))`], app)
        const known = JSON.parse(entry)
        const names = list.split(',').map(part => part.trim().split(/\s+as\s+/)[0]).filter(Boolean)
        lost.push(...names.filter(item => !known.includes(item)).map(item => `${name}/${file}: ${item} from ${from}`))
      }
    }
  }
  if (lost.length) {
    throw new Error(`imports that the kit does not have:\n${lost.join('\n')}`)
  }
}

function checkEntries(app, names) {
  const entries = names.flatMap((name) => {
    const { exports } = read(join(app, 'node_modules', scoped(name), 'package.json'))
    return Object.entries(exports)
      .filter(([entry, target]) => target.import && !entry.includes('*') && !/^\.\/(nuxt|storybook)/.test(entry))
      .map(([entry]) => join(scoped(name), entry))
  })
  const code = `for (const entry of ${JSON.stringify(entries)}) { await import(entry) }`
  run(flags.node, ['--input-type=module', '-e', code], app)
  run(flags.node, [join(app, 'node_modules', scoped('ui'), 'bin', 'momo-ui-skills.mjs'), '--list', app], app)
  console.log(`${entries.length} entries open in Node ${run(flags.node, ['--version'], app).trim()}`)
}

const MARKS = ['m-button', 'm-table', 'm-chart', 'm-map', '<strong>bold</strong>', 'm-image-field', 'm-phone-input', 'm-qr-code']

function checkHtml(html) {
  const lost = MARKS.filter(mark => !html.includes(mark))
  if (lost.length) {
    throw new Error(`the page of the server has no ${lost.join(', ')}:\n${html.slice(0, 4000)}`)
  }
}

function buildVue(app, code) {
  copyFileSync(join(app, 'kit', `${code}.ts`), join(app, 'src', 'kit.ts'))
  const bin = name => join(app, 'node_modules', '.bin', name)
  run(bin('vue-tsc'), ['--noEmit'], app)
  run(bin('vite'), ['build'], app)
  run(bin('vite'), ['build', '--ssr', 'src/server.ts', '--outDir', 'dist-server'], app)
  checkHtml(run(flags.node, ['dist-server/server.js'], app))
}

async function buildNuxt(app) {
  rmSync(join(app, '.output'), { recursive: true, force: true })
  run(join(app, 'node_modules', '.bin', 'nuxt'), ['build'], app)
  const server = spawn(flags.node, ['.output/server/index.mjs'], { cwd: app, env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] })
  let log = ''
  server.stdout.on('data', part => (log += part))
  server.stderr.on('data', part => (log += part))
  try {
    for (let attempt = 0; attempt < 50 && !log.includes('Listening'); attempt++) {
      await new Promise(done => setTimeout(done, 200))
    }
    const answer = await fetch(`http://127.0.0.1:${PORT}/`)
    const html = await answer.text()
    if (answer.status !== 200) {
      throw new Error(`the server answered ${answer.status}\n${log}\n${html.slice(0, 2000)}`)
    }
    checkHtml(html)
  }
  finally {
    server.kill()
  }
}

function freshApp(kind) {
  const app = join(work, 'apps', kind)
  rmSync(app, { recursive: true, force: true })
  cpSync(join(here, 'apps', kind), app, { recursive: true })
  return app
}

async function stage(title, job) {
  const started = Date.now()
  await job()
  console.log(`${title}: ok, ${Math.round((Date.now() - started) / 1000)} s`)
}

say('Archives')
const now = packAll(current)
const old = { ...now, ...packAll(oldest) }
const only = flags.only.split(',')
const vueNames = [...KIT, ...EXTENSIONS]
const pick = (archives, names) => Object.fromEntries(names.map(name => [name, archives[name]]))

if (only.includes('vue')) {
  say('Vue')
  const app = freshApp('vue')
  const kinds = {
    published: () => install(app, latest(vueNames), {}, false),
    oldest: () => install(app, files(pick(old, vueNames)), pick(old, vueNames), true),
    current: () => install(app, files(pick(now, vueNames)), pick(now, vueNames), true),
  }
  for (const [title, kind, code] of [['npm', 'published', 'before'], ['the oldest kit of the ranges', 'oldest', 'before'], ['upgrade', 'current', 'after'], ['rollback to npm', 'published', 'before'], ['upgrade again', 'current', 'after']]) {
    await stage(title, async () => {
      kinds[kind]()
      if (kind !== 'published') {
        checkOneCopy(app, [...KIT.map(scoped), 'vue'])
        await checkImports(app)
        checkEntries(app, kind === 'current' ? vueNames : ['ui', ...EXTENSIONS])
      }
      buildVue(app, code)
    })
  }
}

if (only.includes('nuxt')) {
  say('Nuxt')
  const app = freshApp('nuxt')
  const names = [...vueNames, 'nuxt']
  const direct = ['nuxt', ...EXTENSIONS]
  for (const [title, archives] of [['npm', null], ['upgrade', now], ['rollback to npm', null]]) {
    await stage(title, async () => {
      if (archives) {
        install(app, files(pick(archives, direct)), pick(archives, names), true)
        checkOneCopy(app, [...KIT.map(scoped), 'vue'])
      }
      else {
        install(app, latest(direct), {}, false)
      }
      await buildNuxt(app)
    })
  }
}

console.log(`\nAll of ${current.map(({ name }) => name).join(', ')} work together. Folder: ${pathToFileURL(work)}`)
