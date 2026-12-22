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
  `import type { MessageKey } from '${name}'`,
  'type Not<T> = T extends never ? never : string extends T ? never : T',
  `export const key: Not<MessageKey> = 'close'`,
  `export const used = [${[...entries.map((_, index) => `entry${index}`), ...components].join(', ')}]`,
  '',
].join('\n')

rmSync(folder, { recursive: true, force: true })
mkdirSync(join(folder, 'node_modules', dirname(name)), { recursive: true })
symlinkSync(resolve('.'), join(folder, 'node_modules', name))
writeFileSync(join(folder, 'package.json'), '{ "type": "module" }\n')
writeFileSync(join(folder, 'index.ts'), code)
let failed = false
for (const [module, moduleResolution] of [['ESNext', 'Bundler'], ['NodeNext', 'NodeNext']]) {
  const config = join(folder, `tsconfig.${moduleResolution}.json`)
  writeFileSync(config, JSON.stringify({ compilerOptions: { target: 'ES2023', module, moduleResolution, lib: ['ES2023', 'DOM', 'DOM.Iterable'], strict: true, skipLibCheck: false, noEmit: true, types: [] }, files: ['index.ts'] }))
  try {
    execFileSync(process.execPath, [tsc, '-p', config], { encoding: 'utf8' })
    console.log(`check-types: ${moduleResolution} reads ${entries.length} entries and ${components.length} components`)
  }
  catch (error) {
    failed = true
    console.error(`check-types: ${moduleResolution}\n${error.stdout}`)
  }
}
rmSync(folder, { recursive: true, force: true })
process.exitCode = failed ? 1 : 0
