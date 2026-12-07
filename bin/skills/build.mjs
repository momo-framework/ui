import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'
import { checkSkill, frontmatterOf, skillNameOf } from './format.mjs'

const MAX_LINES = 500

const fail = (message) => {
  throw new Error(`momo-ui-skills: ${message}`)
}

const clean = type => type.replace(/\s*\|\s*undefined\b/g, '').replace(/\s+/g, ' ').trim()
const cell = text => clean(text).replace(/\|/g, '\\|')
const markdownIn = folder => (existsSync(folder) ? readdirSync(folder).filter(file => file.endsWith('.md')).map(file => file.replace(/\.md$/, '')).sort() : [])

export function registeredComponents(root) {
  const file = join(root, 'src', 'index.ts')
  if (!existsSync(file)) {
    return []
  }
  const index = readFileSync(file, 'utf8')
  const block = index.match(/export const components = \{([^}]*)\}/)
  if (!block) {
    return []
  }
  const own = new Set([...index.matchAll(/^import (\w+) from '\.\/components\/\1\.vue'/gm)].map(match => match[1]))
  return block[1].split(/[\s,]+/).filter(name => own.has(name)).sort()
}

export function readNote(file, label) {
  if (!existsSync(file)) {
    fail(`${label} is missing`)
  }
  const text = readFileSync(file, 'utf8').trim()
  const summary = text.split('\n')[0].trim()
  if (!summary || /^[#\-*>|`]/.test(summary)) {
    fail(`${label} must open with a one-line summary`)
  }
  return { text, summary }
}

function partsOf(type) {
  const union = type.match(/Record<((?:"[^"]+"\s*\|?\s*)+),/)
  return union ? [...union[1].matchAll(/"([^"]+)"/g)].map(match => match[1]).sort() : []
}

function typesOf(file) {
  const code = readFileSync(file, 'utf8')
  const blocks = [...code.matchAll(/^export (interface \w+(?:<[^>]*>)? \{[\s\S]*?^\}|type \w+(?:<[^>]*>)? = [^\n]+)/gm)].map(match => match[1])
  return blocks.length ? ['### Types', '', '```ts', blocks.join('\n\n'), '```', ''].join('\n') : ''
}

function apiOf(meta, file) {
  const props = meta.props.filter(prop => !prop.global)
  const pt = props.find(prop => prop.name === 'pt')
  const shown = props.filter(prop => prop.name !== 'pt')
  const lines = []
  if (shown.length) {
    lines.push('### Props', '', '| Prop | Type | Default |', '| --- | --- | --- |')
    for (const prop of shown) {
      lines.push(`| \`${prop.name}\`${prop.required ? ' *' : ''} | \`${cell(prop.type)}\` | ${prop.default === undefined ? '' : `\`${cell(String(prop.default))}\``} |`)
    }
    lines.push('', '`*` required.', '')
  }
  if (meta.events.length) {
    lines.push('### Events', '', ...meta.events.map(event => `- \`${event.name}\` \`${clean(event.type)}\``), '')
  }
  if (meta.slots.length) {
    lines.push('### Slots', '', ...meta.slots.map(slot => `- \`${slot.name}\`${slot.type && slot.type !== 'any' ? ` \`${clean(slot.type)}\`` : ''}`), '')
  }
  const exposed = meta.exposed.filter(member => !member.name.startsWith('$'))
  if (exposed.length) {
    lines.push('### Exposed', '', ...exposed.map(member => `- \`${member.name}\``), '')
  }
  const parts = pt ? partsOf(pt.type) : []
  if (parts.length) {
    lines.push('### Parts', '', `\`pt\` and \`[data-part]\`: ${parts.map(part => `\`${part}\``).join(', ')}.`, '')
  }
  lines.push(typesOf(file))
  return lines.join('\n')
}

function exportsOf(root, ts) {
  const entry = join(root, 'src', 'index.ts')
  const config = ts.getParsedCommandLineOfConfigFile(join(root, 'tsconfig.json'), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} })
  const program = ts.createProgram([entry], config?.options ?? {})
  const checker = program.getTypeChecker()
  const source = program.getSourceFile(entry)
  const flags = ts.TypeFormatFlags.NoTruncation
  const plain = text => text.replace(/import\("[^"]+"\)\./g, '')
  const out = new Map()
  for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(source))) {
    const real = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
    const file = real.declarations?.[0]?.getSourceFile().fileName ?? ''
    if (!(real.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable)) || relative(join(root, 'src'), file).startsWith('..')) {
      continue
    }
    const type = checker.getTypeOfSymbolAtLocation(real, source)
    const calls = type.getCallSignatures()
    out.set(symbol.name, calls.length
      ? calls.map(call => `${symbol.name}${plain(checker.signatureToString(call, source, flags))}`).join('\n')
      : `const ${symbol.name}: ${plain(checker.typeToString(type, source, flags))}`)
  }
  return out
}

function linksOf(folder) {
  const broken = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry)
      if (statSync(path).isDirectory()) {
        walk(path)
      }
      else if (entry.endsWith('.md')) {
        for (const [, target] of readFileSync(path, 'utf8').matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
          if (!/^[a-z]+:/i.test(target) && !existsSync(join(dirname(path), target))) {
            broken.push(`${relative(folder, path)} → ${target}`)
          }
        }
      }
    }
  }
  walk(folder)
  return broken
}

function tableOf(head, rows) {
  return [`| ${head} | Use it for |`, '| --- | --- |', ...rows.map(([link, summary]) => `| ${link} | ${summary.replace(/\|/g, '\\|')} |`)].join('\n')
}

export function buildSkill(dir, { log = console.log } = {}) {
  const root = resolve(dir)
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const name = skillNameOf(pkg.name)
  const source = join(root, 'skills', name)
  if (!existsSync(join(source, 'SKILL.md'))) {
    fail(`skills/${name}/SKILL.md is missing: a package named ${pkg.name} keeps its skill there`)
  }
  const others = readdirSync(join(root, 'skills')).filter(entry => entry !== name)
  if (others.length) {
    fail(`skills/ holds ${others.join(', ')} besides ${name}: one package, one skill`)
  }
  const require = createRequire(join(root, 'package.json'))
  const target = join(root, 'dist', 'skills', name)
  const components = registeredComponents(root)
  const componentsDir = join(root, 'src', 'components')
  const strayNotes = markdownIn(componentsDir).filter(note => !components.includes(note))
  if (strayNotes.length) {
    fail(`src/components/${strayNotes[0]}.md describes a component that src/index.ts does not register`)
  }

  rmSync(target, { recursive: true, force: true })
  mkdirSync(target, { recursive: true })

  const componentRows = []
  if (components.length) {
    const { createChecker } = require('vue-component-meta')
    const checker = createChecker(join(root, 'tsconfig.json'), { forceUseTs: true, printer: { newLine: 1 } })
    mkdirSync(join(target, 'references', 'components'), { recursive: true })
    for (const component of components) {
      const file = join(componentsDir, `${component}.vue`)
      const { text, summary } = readNote(join(componentsDir, `${component}.md`), `src/components/${component}.md`)
      writeFileSync(join(target, 'references', 'components', `${component}.md`), `# M${component}\n\n${text}\n\n## API\n\n${apiOf(checker.getComponentMeta(file), file)}`.trimEnd() + '\n')
      componentRows.push([`[\`M${component}\`](references/components/${component}.md)`, summary])
    }
  }

  const functionsDir = join(source, 'functions')
  const documented = markdownIn(functionsDir)
  const functionRows = []
  if (existsSync(join(root, 'src', 'index.ts'))) {
    const exported = exportsOf(root, require('typescript'))
    const missing = [...exported.keys()].filter(fn => /^use[A-Z]/.test(fn) && !documented.includes(fn))
    if (missing.length) {
      fail(`skills/${name}/functions/${missing[0]}.md is missing`)
    }
    if (documented.length) {
      mkdirSync(join(target, 'references', 'functions'), { recursive: true })
    }
    for (const fn of documented) {
      if (!exported.has(fn)) {
        fail(`skills/${name}/functions/${fn}.md describes ${fn}, which src/index.ts does not export`)
      }
      const { text, summary } = readNote(join(functionsDir, `${fn}.md`), `skills/${name}/functions/${fn}.md`)
      writeFileSync(join(target, 'references', 'functions', `${fn}.md`), [`# ${fn}`, '', text, '', '## Signature', '', '```ts', exported.get(fn), '```', ''].join('\n'))
      functionRows.push([`[\`${fn}\`](references/functions/${fn}.md)`, summary])
    }
  }

  let skill = readFileSync(join(source, 'SKILL.md'), 'utf8')
  for (const [marker, rows, head] of [['{{components}}', componentRows, 'Component'], ['{{functions}}', functionRows, 'Function']]) {
    if (rows.length && !skill.includes(marker)) {
      fail(`skills/${name}/SKILL.md has no ${marker} marker for its ${rows.length} pages`)
    }
    skill = skill.replace(marker, rows.length ? tableOf(head, rows) : '')
  }
  const { data } = frontmatterOf(skill)
  skill = skill.replace(/^---\n([\s\S]*?)\n---\n/, (block, body) => (data.metadata ? block : `---\n${body}\nmetadata:\n  version: "${pkg.version}"\n---\n`))
  for (const extra of readdirSync(source).filter(entry => entry !== 'SKILL.md' && entry !== 'functions')) {
    cpSync(join(source, extra), join(target, extra), { recursive: true })
  }
  writeFileSync(join(target, 'SKILL.md'), skill)

  const problems = checkSkill(target)
  const lines = skill.split('\n').length
  if (lines > MAX_LINES) {
    problems.push(`SKILL.md has ${lines} lines after the index tables, the limit is ${MAX_LINES}`)
  }
  problems.push(...linksOf(target).map(link => `broken link ${link}`))
  if (problems.length) {
    fail(`dist/skills/${name}: ${problems.join('; ')}`)
  }
  log(`momo-ui-skills: ${components.length} components, ${functionRows.length} functions → dist/skills/${name}`)
  return { name, target, components, functions: documented }
}
