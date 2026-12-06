import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { createChecker } from 'vue-component-meta'

const root = fileURLToPath(new URL('..', import.meta.url))
const source = join(root, 'skills', 'momo-ui')
const notes = join(source, 'notes')
const apiNotes = join(notes, 'api')
const target = join(root, 'dist', 'skills', 'momo-ui')
const dump = process.argv.includes('--dump')

export function componentNames() {
  const index = readFileSync(join(root, 'src', 'index.ts'), 'utf8')
  const block = index.match(/export const components = \{([\s\S]*?)\n\}/)
  if (!block) {
    throw new Error('build-skills: no components map in src/index.ts')
  }
  const own = new Set([...index.matchAll(/^import (\w+) from '\.\/components\/\1\.vue'/gm)].map(match => match[1]))
  return [...block[1].matchAll(/^\s*([A-Z]\w*)/gm)].map(match => match[1]).filter(name => own.has(name)).sort()
}

const clean = type => type.replace(/\s*\|\s*undefined\b/g, '').replace(/\s+/g, ' ').trim()
const cell = text => clean(text).replace(/\|/g, '\\|')

function partsOf(type) {
  const union = type.match(/Record<((?:"[^"]+"\s*\|?\s*)+),/)
  return union ? [...union[1].matchAll(/"([^"]+)"/g)].map(match => match[1]).sort() : []
}

function noteOf(name) {
  const file = join(notes, `${name}.md`)
  if (!existsSync(file)) {
    throw new Error(`build-skills: skills/momo-ui/notes/${name}.md is missing`)
  }
  const text = readFileSync(file, 'utf8').trim()
  const summary = text.split('\n')[0].trim()
  if (!summary || summary.startsWith('#')) {
    throw new Error(`build-skills: notes/${name}.md must open with a one-line summary`)
  }
  return { text, summary }
}

function typesOf(name) {
  const code = readFileSync(join(root, 'src', 'components', `${name}.vue`), 'utf8')
  const blocks = []
  const pattern = /^export (interface \w+(?:<[^>]*>)? \{[\s\S]*?^\}|type \w+(?:<[^>]*>)? = [^\n]+)/gm
  for (const match of code.matchAll(pattern)) {
    blocks.push(match[1])
  }
  return blocks.length ? ['### Types', '', '```ts', blocks.join('\n\n'), '```', ''].join('\n') : ''
}

function api(meta, name) {
  const props = meta.props.filter(p => !p.global)
  const pt = props.find(p => p.name === 'pt')
  const lines = []
  const shown = props.filter(p => p.name !== 'pt')
  if (shown.length) {
    lines.push('### Props', '', '| Prop | Type | Default |', '| --- | --- | --- |')
    for (const p of shown) {
      lines.push(`| \`${p.name}\`${p.required ? ' *' : ''} | \`${cell(p.type)}\` | ${p.default === undefined ? '' : `\`${cell(String(p.default))}\``} |`)
    }
    lines.push('', '`*` required.', '')
  }
  if (meta.events.length) {
    lines.push('### Events', '', ...meta.events.map(e => `- \`${e.name}\` \`${clean(e.type)}\``), '')
  }
  if (meta.slots.length) {
    lines.push('### Slots', '', ...meta.slots.map(s => `- \`${s.name}\`${s.type && s.type !== 'any' ? ` \`${clean(s.type)}\`` : ''}`), '')
  }
  const exposed = meta.exposed.filter(e => !e.name.startsWith('$'))
  if (exposed.length) {
    lines.push('### Exposed', '', ...exposed.map(e => `- \`${e.name}\``), '')
  }
  const parts = pt ? partsOf(pt.type) : []
  if (parts.length) {
    lines.push('### Parts', '', `\`pt\` and \`[data-part]\`: ${parts.map(p => `\`${p}\``).join(', ')}.`, '')
  }
  lines.push(typesOf(name))
  return lines.join('\n')
}

function exportsOfKit() {
  const config = ts.getParsedCommandLineOfConfigFile(join(root, 'tsconfig.json'), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} })
  const program = ts.createProgram([join(root, 'src', 'index.ts')], config.options)
  const checker = program.getTypeChecker()
  const entry = program.getSourceFile(join(root, 'src', 'index.ts'))
  const flags = ts.TypeFormatFlags.NoTruncation
  const plain = text => text.replace(/import\("[^"]+"\)\./g, '')
  const out = new Map()
  for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(entry))) {
    const real = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
    const file = real.declarations?.[0]?.getSourceFile().fileName ?? ''
    if (!(real.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable)) || relative(join(root, 'src'), file).startsWith('..')) {
      continue
    }
    const type = checker.getTypeOfSymbolAtLocation(real, entry)
    const calls = type.getCallSignatures()
    const signature = calls.length
      ? calls.map(call => `${symbol.name}${plain(checker.signatureToString(call, entry, flags))}`).join('\n')
      : `const ${symbol.name}: ${plain(checker.typeToString(type, entry, flags))}`
    out.set(symbol.name, signature)
  }
  return out
}

function apiPages() {
  const kit = exportsOfKit()
  const documented = existsSync(apiNotes) ? readdirSync(apiNotes).map(file => file.replace(/\.md$/, '')) : []
  for (const name of documented) {
    if (!kit.has(name)) {
      throw new Error(`build-skills: notes/api/${name}.md describes ${name}, which src/index.ts does not export`)
    }
  }
  for (const name of kit.keys()) {
    if (/^use[A-Z]/.test(name) && !documented.includes(name)) {
      throw new Error(`build-skills: skills/momo-ui/notes/api/${name}.md is missing`)
    }
  }
  return documented.sort().map((name) => {
    const text = readFileSync(join(apiNotes, `${name}.md`), 'utf8').trim()
    const summary = text.split('\n')[0].trim()
    if (!summary || summary.startsWith('#')) {
      throw new Error(`build-skills: notes/api/${name}.md must open with a one-line summary`)
    }
    return { name, summary, page: [`# ${name}`, '', text, '', '## Signature', '', '```ts', kit.get(name), '```'].join('\n') + '\n' }
  })
}

const names = componentNames()
const checker = createChecker(join(root, 'tsconfig.json'), { forceUseTs: true, printer: { newLine: 1 } })
const metaOf = name => checker.getComponentMeta(join(root, 'src', 'components', `${name}.vue`))

if (dump) {
  for (const name of names) {
    const meta = metaOf(name)
    const props = meta.props.filter(p => !p.global && p.name !== 'pt' && p.name !== 'unstyled')
    console.log(`${name}: ${props.map(p => `${p.name}${p.required ? '*' : ''}:${clean(p.type).slice(0, 70)}${p.default === undefined ? '' : `=${p.default}`}`).join('; ')} || ev ${meta.events.map(e => e.name).join(',')} || sl ${meta.slots.map(s => s.name).join(',')}`)
  }
  process.exit(0)
}

rmSync(target, { recursive: true, force: true })
mkdirSync(join(target, 'components'), { recursive: true })

const index = []
for (const name of names) {
  const { text, summary } = noteOf(name)
  writeFileSync(join(target, 'components', `${name}.md`), `# M${name}\n\n${text}\n\n## API\n\n${api(metaOf(name), name)}`.trimEnd() + '\n')
  index.push(`| [\`M${name}\`](components/${name}.md) | ${summary.replace(/\|/g, '\\|')} |`)
}

const functions = apiPages()
mkdirSync(join(target, 'api'), { recursive: true })
for (const { name, page } of functions) {
  writeFileSync(join(target, 'api', `${name}.md`), page)
}

const skill = readFileSync(join(source, 'SKILL.md'), 'utf8')
for (const marker of ['{{components}}', '{{api}}']) {
  if (!skill.includes(marker)) {
    throw new Error(`build-skills: SKILL.md has no ${marker} marker`)
  }
}
writeFileSync(join(target, 'SKILL.md'), skill
  .replace('{{components}}', ['| Component | Use it for |', '| --- | --- |', ...index].join('\n'))
  .replace('{{api}}', ['| Function | Use it for |', '| --- | --- |', ...functions.map(({ name, summary }) => `| [\`${name}\`](api/${name}.md) | ${summary.replace(/\|/g, '\\|')} |`)].join('\n')))
for (const extra of readdirSync(source).filter(file => file !== 'SKILL.md' && file !== 'notes')) {
  cpSync(join(source, extra), join(target, extra), { recursive: true })
}
console.log(`build-skills: ${names.length} components, ${functions.length} functions → dist/skills/momo-ui`)
