import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import ts from 'typescript'
import { catalogOf } from '../bin/skills/build.mjs'
import { removedFrom, sortedUnions } from './api-lines.mjs'

const { values: flags } = parseArgs({ options: { root: { type: 'string', default: '.' }, out: { type: 'string', default: 'api.txt' }, check: { type: 'boolean', default: false }, compare: { type: 'string' } } })
const root = resolve(flags.root)
const { name, exports } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const flat = text => sortedUnions(text.replace(/import\("[^"]+"\)\./g, '').replace(/\s+/g, ' ').trim())

function entryLines() {
  const entries = Object.entries(exports)
    .filter(([entry, target]) => target.types && !entry.includes('*'))
    .map(([entry, target]) => [entry, join(root, target.types)])
  const program = ts.createProgram(entries.map(([, file]) => file), { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ES2023, skipLibCheck: true, strict: true })
  const checker = program.getTypeChecker()
  return entries.flatMap(([entry, file]) => {
    const source = program.getSourceFile(file)
    return checker.getExportsOfModule(checker.getSymbolAtLocation(source)).map((symbol) => {
      const real = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
      if (!(real.flags & ts.SymbolFlags.Value)) {
        return `entry ${entry} type ${symbol.name}`
      }
      const calls = checker.getTypeOfSymbolAtLocation(real, source).getCallSignatures()
      const shape = real.flags & ts.SymbolFlags.Function ? calls.map(call => ` ${flat(checker.signatureToString(call, source, ts.TypeFormatFlags.NoTruncation))}`).join(' &') : ''
      return `entry ${entry} value ${symbol.name}${shape}`
    })
  })
}

function componentLines() {
  const { createChecker } = createRequire(import.meta.url)('vue-component-meta')
  const checker = createChecker(join(root, 'tsconfig.json'), { forceUseTs: true, printer: { newLine: 1 } })
  return catalogOf(root).filter(({ entry, public: shown }) => shown && entry.startsWith('.')).flatMap(({ name: component, entry }) => {
    const meta = checker.getComponentMeta(join(root, 'src', `${entry}.vue`))
    return [
      `component ${component}`,
      ...meta.props.filter(prop => !prop.global && prop.name !== 'pt').map(prop => `component ${component} prop ${prop.name}${prop.required ? '' : '?'}: ${flat(prop.type)}`),
      ...meta.events.map(event => `component ${component} event ${event.name}: ${flat(event.type)}`),
      ...meta.slots.map(slot => `component ${component} slot ${slot.name}: ${flat(slot.type ?? 'any')}`),
    ]
  })
}

function partLines() {
  const file = join(root, 'src', 'parts.ts')
  return existsSync(file)
    ? [...readFileSync(file, 'utf8').matchAll(/^ {2}'?([\w-]+)'?: (.+)$/gm)].flatMap(([, scope, parts]) => [...parts.matchAll(/'(\w+)'/g)].map(([, part]) => `part ${scope} ${part}`))
    : []
}

function tokenLines() {
  const sheets = Object.values(exports).filter(target => typeof target === 'string' && target.endsWith('.css'))
  return [...new Set(sheets.flatMap(sheet => readFileSync(join(root, sheet), 'utf8').match(/--m-[\w-]+/g) ?? []))].map(token => `token ${token}`)
}

const lines = [...new Set([...Object.keys(exports).map(entry => `entry ${entry}`), ...entryLines(), ...componentLines(), ...partLines(), ...tokenLines()])].sort()
const text = `${lines.join('\n')}\n`

if (flags.compare) {
  const removed = removedFrom(readFileSync(flags.compare, 'utf8'), text)
  console.log(removed.join('\n'))
}
else if (flags.check) {
  const before = existsSync(flags.out) ? readFileSync(flags.out, 'utf8') : ''
  if (before !== text) {
    const gone = removedFrom(before, text).map(line => `- ${line}`)
    const added = removedFrom(text, before).map(line => `+ ${line}`)
    console.error(`${flags.out} is not the public surface of ${name}. A line with a minus breaks an app: add it to "Moving from" of CHANGELOG.md. Then run pnpm run api.\n${[...gone, ...added].join('\n')}`)
    process.exit(1)
  }
  console.log(`${lines.length} lines of the public surface are as in ${flags.out}`)
}
else {
  writeFileSync(flags.out, text)
  console.log(`${lines.length} lines in ${flags.out}`)
}
