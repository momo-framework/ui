import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { catalogOf } from '../bin/skills/build.mjs'

const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc')
const { name, exports } = JSON.parse(readFileSync('package.json', 'utf8'))
const folder = resolve('.vitest/types')
const entries = Object.entries(exports).filter(([, target]) => target.types && !target.types.includes('*')).map(([entry]) => join(name, entry))
const components = catalogOf('.').filter(({ entry, public: shown }) => shown && entry.startsWith('.')).map(entry => entry.name)

const code = [
  ...entries.map((entry, index) => `import * as entry${index} from '${entry}'`),
  ...components.map(component => `import ${component} from '${name}/components/${component}'`),
  `import type { ComponentDefaults, GlobalPassThrough, MessageKey } from '${name}'`,
  'type Not<T> = T extends never ? never : string extends T ? never : T',
  `export const key: Not<MessageKey> = 'close'`,
  `declare module '${name}' { interface DefaultProps { PatientBadge: { size?: 'sm' | 'md' } } interface PartNames { 'patient-badge': 'root' | 'dot' } }`,
  `export const defaults: ComponentDefaults = { PatientBadge: { size: 'sm' }, Button: { size: 'sm' } }`,
  `export const parts: GlobalPassThrough = { 'patient-badge': { dot: 'x' }, 'table': { cell: 'y' } }`,
  `export const used = [${[...entries.map((_, index) => `entry${index}`), ...components].join(', ')}]`,
  '',
].join('\n')

const PAGES = ['README.md', 'stories/Introduction.mdx', 'stories/Packages.mdx']
const importsOf = snippet => [...snippet.matchAll(/from '([^']+)'|^import '([^']+)'/gm)].map(([, from, bare]) => from ?? bare)
const snippets = PAGES.flatMap(page => [...readFileSync(page, 'utf8').matchAll(/```ts\n([\s\S]*?)```/g)].map(([, text], index) => ({ page, index, text })))
  .filter(({ text }) => importsOf(text).length > 0 && importsOf(text).every(from => /^(vue|vite|@vitejs\/plugin-vue|@momo-framework\/(ui|themes|motion))(\/|$)/.test(from)))
const own = createRequire(join(resolve('.'), 'package.json'))
const lostStyles = snippets.flatMap(({ page, text }) => importsOf(text).filter(from => from.endsWith('.css')).filter((from) => {
  try {
    own.resolve(from)
    return false
  }
  catch {
    return true
  }
}).map(from => `${page}: ${from}`))
if (lostStyles.length > 0) {
  throw new Error(`The pages import styles that the package does not have:\n${lostStyles.join('\n')}`)
}
const pages = snippets.map(({ text }, index) => [`page${index}.ts`, `import type { App } from 'vue'\ndeclare const app: App\n${text}\nexport { app }\n`])

rmSync(folder, { recursive: true, force: true })
mkdirSync(join(folder, 'node_modules', dirname(name)), { recursive: true })
symlinkSync(resolve('.'), join(folder, 'node_modules', name))
writeFileSync(join(folder, 'package.json'), '{ "type": "module" }\n')
writeFileSync(join(folder, 'index.ts'), code)
writeFileSync(join(folder, 'styles.d.ts'), `declare module '*.css'\n`)
for (const [file, text] of pages) {
  writeFileSync(join(folder, file), text)
}
let failed = false
for (const [module, moduleResolution] of [['ESNext', 'Bundler'], ['NodeNext', 'NodeNext']]) {
  const config = join(folder, `tsconfig.${moduleResolution}.json`)
  writeFileSync(config, JSON.stringify({ compilerOptions: { target: 'ES2023', module, moduleResolution, lib: ['ES2023', 'DOM', 'DOM.Iterable'], strict: true, skipLibCheck: false, noEmit: true, types: [] }, files: ['index.ts', 'styles.d.ts', ...pages.map(([file]) => file)] }))
  try {
    execFileSync(process.execPath, [tsc, '-p', config], { encoding: 'utf8' })
    console.log(`check-types: ${moduleResolution} reads ${entries.length} entries, ${components.length} components and ${pages.length} examples of the docs`)
  }
  catch (error) {
    failed = true
    console.error(`check-types: ${moduleResolution}\n${error.stdout}`)
  }
}
rmSync(folder, { recursive: true, force: true })
process.exitCode = failed ? 1 : 0
