import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { buildSkill } from '../bin/skills/build.mjs'
import { checkSkill, frontmatterOf, skillNameOf } from '../bin/skills/format.mjs'
import { findSkills, installSkills } from '../bin/skills/install.mjs'

const root = join(import.meta.dirname, '..')
const scratch = join(root, '.vitest')
const made: string[] = []
const quiet = { log: () => {} }

function folder(): string {
  mkdirSync(scratch, { recursive: true })
  const dir = mkdtempSync(join(scratch, 'skill-'))
  made.push(dir)
  return dir
}

function write(base: string, files: Record<string, string>): string {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(base, path)), { recursive: true })
    writeFileSync(join(base, path), text)
  }
  return base
}

const SKILL = '---\nname: momo-demo\ndescription: Demo package of Momo UI. Use when a test needs a skill.\n---\n\n# Demo\n\n{{components}}\n\n{{functions}}\n'

function demo(overrides: Record<string, string | null> = {}): string {
  const base: Record<string, string> = {
    'package.json': JSON.stringify({ name: '@momo-framework/demo', version: '1.2.3', exports: { '.': { import: './dist/index.js' } } }),
    'tsconfig.json': JSON.stringify({ compilerOptions: { strict: true, module: 'ESNext', moduleResolution: 'Bundler', allowImportingTsExtensions: true, noEmit: true, skipLibCheck: true }, include: ['src'] }),
    'src/catalog.ts': 'export const catalog = [{ name: \'Badge\', entry: \'./components/Badge\', public: true }, { name: \'Hidden\', entry: \'./components/Hidden\', public: false }]\n',
    'src/index.ts': 'export function useDemo(size: number): string {\n  return String(size)\n}\n',
    'src/components/Badge.vue': '<script setup lang="ts">\ndefineProps<{ label: string, tone?: \'info\' | \'positive\' }>()\n</script>\n\n<template><span>{{ label }}</span></template>\n',
    'src/components/Badge.md': 'A short status next to a name.\n\nPut the word in `label`.\n',
    'skills/momo-demo/SKILL.md': SKILL,
    'skills/momo-demo/functions/useDemo.md': 'Turns a size into a string.\n',
    'skills/momo-demo/references/guide.md': 'A page written by hand.\n',
  }
  const files = Object.entries({ ...base, ...overrides }).filter((entry): entry is [string, string] => entry[1] !== null)
  return write(folder(), Object.fromEntries(files))
}

afterEach(() => {
  for (const dir of made.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('the format of a skill', () => {
  it('names the skill of a package after the package', () => {
    expect(skillNameOf('@momo-framework/ui')).toBe('momo-ui')
    expect(skillNameOf('@momo-framework/qrcode')).toBe('momo-qrcode')
  })

  it('reads frontmatter with a nested metadata map and quoted values', () => {
    const { data, found } = frontmatterOf('---\nname: a\ndescription: "b c"\nmetadata:\n  version: "1.0.0"\n---\nbody')
    expect(found).toBe(true)
    expect(data).toEqual({ name: 'a', description: 'b c', metadata: { version: '1.0.0' } })
    expect(frontmatterOf('# no frontmatter').found).toBe(false)
  })

  it('reports every rule of the specification a skill breaks', () => {
    const dir = write(folder(), { 'Bad--Name/SKILL.md': `---\nname: Bad--Name\ndescription: ${'x'.repeat(1025)}\ncompatibility: ${'y'.repeat(501)}\nversion: 1\n---\n` })
    const problems = checkSkill(join(dir, 'Bad--Name')).join('\n')
    expect(problems).toContain('a-z, 0-9 and single hyphens')
    expect(problems).toContain('1 to 1024 characters, it has 1025')
    expect(problems).toContain('compatibility must be at most 500')
    expect(problems).toContain('unknown frontmatter fields: version')
    const other = write(folder(), { 'momo-a/SKILL.md': '---\nname: momo-b\ndescription: x\nmetadata: flat\n---\n', 'momo-c/SKILL.md': 'no frontmatter' })
    expect(checkSkill(join(other, 'momo-a')).join('\n')).toMatch(/must equal the folder name[\s\S]*metadata must be a map/)
    expect(checkSkill(join(other, 'momo-c'))).toEqual(['SKILL.md opens without YAML frontmatter'])
  })
})

describe('momo-ui-skills build', () => {
  it('builds the skill with component and function pages, the version and the hand-written pages', () => {
    const dir = demo()
    const result = buildSkill(dir, quiet)
    expect(result).toMatchObject({ name: 'momo-demo', components: ['Badge'], functions: ['useDemo'] })
    const skill = readFileSync(join(dir, 'dist/skills/momo-demo/SKILL.md'), 'utf8')
    expect(skill).toContain('metadata:\n  version: "1.2.3"')
    expect(skill).toContain('| [`MBadge`](references/components/Badge.md) | A short status next to a name. |')
    expect(skill).toContain('| [`useDemo`](references/functions/useDemo.md) | Turns a size into a string. |')
    const badge = readFileSync(join(dir, 'dist/skills/momo-demo/references/components/Badge.md'), 'utf8')
    expect(badge).toMatch(/^# MBadge\n\nA short status/)
    expect(badge).toContain('| `label` * | `string` |')
    expect(readFileSync(join(dir, 'dist/skills/momo-demo/references/functions/useDemo.md'), 'utf8')).toContain('useDemo(size: number): string')
    expect(existsSync(join(dir, 'dist/skills/momo-demo/references/guide.md'))).toBe(true)
    expect(existsSync(join(dir, 'dist/skills/momo-demo/functions'))).toBe(false)
  })

  it('keeps metadata written by hand', () => {
    const dir = demo({ 'skills/momo-demo/SKILL.md': SKILL.replace('---\n\n#', 'metadata:\n  owner: momo\n---\n\n#') })
    buildSkill(dir, quiet)
    expect(readFileSync(join(dir, 'dist/skills/momo-demo/SKILL.md'), 'utf8')).not.toContain('version:')
  })

  it.each([
    ['a missing skill', { 'skills/momo-demo/SKILL.md': null }, 'skills/momo-demo/SKILL.md is missing'],
    ['a second skill', { 'skills/other/SKILL.md': SKILL }, 'skills/ holds other besides momo-demo'],
    ['a missing note', { 'src/components/Badge.md': null }, 'src/components/Badge.md is missing'],
    ['a note of no component', { 'src/components/Ghost.md': 'Nothing.\n' }, 'Ghost.md describes a component that src/catalog.ts does not list'],
    ['a note that opens with a heading', { 'src/components/Badge.md': '# Badge\n' }, 'must open with a one-line summary'],
    ['a composable without a page', { 'skills/momo-demo/functions/useDemo.md': null }, 'functions/useDemo.md is missing'],
    ['a page of no export', { 'skills/momo-demo/functions/useGhost.md': 'Nothing.\n' }, 'describes useGhost, which no entry of the package exports'],
    ['no place for the index', { 'skills/momo-demo/SKILL.md': SKILL.replace('{{components}}', '') }, 'has no {{components}} marker for its 1 pages'],
    ['a broken link', { 'skills/momo-demo/references/guide.md': '[x](missing.md)\n' }, 'broken link references/guide.md → missing.md'],
    ['a body over 500 lines', { 'skills/momo-demo/SKILL.md': SKILL + 'line\n'.repeat(500) }, 'the limit is 500'],
    ['a name that breaks the format', { 'skills/momo-demo/SKILL.md': SKILL.replace('name: momo-demo', 'name: demo') }, 'must equal the folder name'],
  ])('stops on %s', (_, overrides, message) => {
    expect(() => buildSkill(demo(overrides), quiet)).toThrow(message)
  })

  it('builds a package without components or an index from its hand-written skill', () => {
    const dir = demo({ 'src/index.ts': null, 'src/catalog.ts': null, 'src/components/Badge.vue': null, 'src/components/Badge.md': null, 'skills/momo-demo/functions/useDemo.md': null })
    expect(buildSkill(dir, quiet)).toMatchObject({ components: [], functions: [] })
    expect(readFileSync(join(dir, 'dist/skills/momo-demo/SKILL.md'), 'utf8')).not.toContain('{{')
  })
})

describe('momo-ui-skills install', () => {
  const app = (skills: Record<string, string>) => {
    const dir = folder()
    for (const [pkg, text] of Object.entries(skills)) {
      write(dir, { [`node_modules/@momo-framework/${pkg}/dist/skills/momo-${pkg}/SKILL.md`]: text, [`node_modules/@momo-framework/${pkg}/dist/skills/momo-${pkg}/references/a.md`]: 'A.\n' })
    }
    write(dir, { 'node_modules/@momo-framework/themes/package.json': '{}' })
    return dir
  }

  it('copies every skill of the installed packages into .claude/skills and, when asked, .agents/skills', () => {
    const dir = app({ ui: '---\nname: momo-ui\ndescription: The kit.\n---\n', phone: '---\nname: momo-phone\ndescription: The phone.\n---\n' })
    expect(findSkills(dir).map(skill => `${skill.pkg} ${skill.name} ${skill.description}`).sort()).toEqual(['@momo-framework/phone momo-phone The phone.', '@momo-framework/ui momo-ui The kit.'])
    installSkills(dir, { agents: true, ...quiet })
    for (const base of ['.claude/skills', '.agents/skills']) {
      expect(existsSync(join(dir, base, 'momo-ui/references/a.md'))).toBe(true)
      expect(existsSync(join(dir, base, 'momo-phone/SKILL.md'))).toBe(true)
    }
  })

  const UI = '---\nname: momo-ui\ndescription: The kit.\n---\n'
  const PHONE = '---\nname: momo-phone\ndescription: The phone.\n---\n'
  const skill = (dir: string, name: string) => join(dir, '.claude/skills', name)

  it('updates its own files and drops those a new version no longer has', () => {
    const dir = app({ ui: UI })
    installSkills(dir, quiet)
    rmSync(join(dir, 'node_modules/@momo-framework/ui/dist/skills/momo-ui/references'), { recursive: true })
    installSkills(dir, quiet)
    expect(existsSync(join(skill(dir, 'momo-ui'), 'references'))).toBe(false)
    expect(existsSync(join(dir, '.momo-ui-skills'))).toBe(false)
    expect(readdirSync(join(dir, '.claude/skills'))).toEqual(['momo-ui'])
  })

  it('copies nothing over files changed by hand, and keeps them aside with force', () => {
    const dir = app({ phone: PHONE, ui: UI })
    installSkills(dir, quiet)
    write(skill(dir, 'momo-ui'), { 'references/a.md': 'Mine.\n', 'references/own.md': 'Own.\n' })
    write(dir, { 'node_modules/@momo-framework/phone/dist/skills/momo-phone/references/a.md': 'B.\n' })
    expect(() => installSkills(dir, quiet)).toThrow('.claude/skills/momo-ui/references/a.md, .claude/skills/momo-ui/references/own.md')
    expect(readFileSync(join(skill(dir, 'momo-phone'), 'references/a.md'), 'utf8')).toBe('A.\n')
    const lines: string[] = []
    installSkills(dir, { force: true, log: line => lines.push(line) })
    expect(lines).toContain('momo-ui-skills: the previous .claude/skills/momo-ui is kept in .momo-ui-skills/.claude/skills/momo-ui')
    expect(readFileSync(join(skill(dir, 'momo-ui'), 'references/a.md'), 'utf8')).toBe('A.\n')
    expect(readFileSync(join(dir, '.momo-ui-skills/.claude/skills/momo-ui/references/own.md'), 'utf8')).toBe('Own.\n')
  })

  it('keeps a skill it did not install in a copy, each time in a new one', () => {
    const dir = app({ ui: UI })
    for (const text of ['One.\n', 'Two.\n']) {
      rmSync(skill(dir, 'momo-ui'), { recursive: true, force: true })
      write(skill(dir, 'momo-ui'), { 'SKILL.md': text })
      installSkills(dir, quiet)
    }
    expect(readFileSync(join(dir, '.momo-ui-skills/.claude/skills/momo-ui/SKILL.md'), 'utf8')).toBe('One.\n')
    expect(readFileSync(join(dir, '.momo-ui-skills/.claude/skills/momo-ui-2/SKILL.md'), 'utf8')).toBe('Two.\n')
  })

  it('puts everything back when a later skill fails', () => {
    const dir = app({ phone: PHONE, ui: UI })
    installSkills(dir, quiet)
    write(dir, { 'node_modules/@momo-framework/phone/dist/skills/momo-phone/references/a.md': 'B.\n', '.momo-ui-skills': 'a file in the way\n' })
    rmSync(join(skill(dir, 'momo-ui'), '.momo-skill.json'))
    write(skill(dir, 'momo-ui'), { 'references/a.md': 'Mine.\n' })
    expect(() => installSkills(dir, quiet)).toThrow()
    expect(readFileSync(join(skill(dir, 'momo-phone'), 'references/a.md'), 'utf8')).toBe('A.\n')
    expect(readFileSync(join(skill(dir, 'momo-ui'), 'references/a.md'), 'utf8')).toBe('Mine.\n')
    expect(readdirSync(join(dir, '.claude/skills')).sort()).toEqual(['momo-phone', 'momo-ui'])
  })

  it('stops before writing when two packages ship one name', () => {
    const dir = app({ ui: UI })
    write(dir, { 'node_modules/@momo-framework/other/dist/skills/momo-ui/SKILL.md': UI })
    expect(() => installSkills(dir, quiet)).toThrow('@momo-framework/other and @momo-framework/ui both ship a skill momo-ui')
    expect(existsSync(join(dir, '.claude'))).toBe(false)
  })

  it('refuses a broken skill and a project without packages', () => {
    expect(() => installSkills(app({ ui: '---\nname: wrong\ndescription: x\n---\n' }), quiet)).toThrow('ships a broken skill momo-ui')
    expect(() => installSkills(folder(), quiet)).toThrow('no skills in')
    expect(findSkills(folder())).toEqual([])
  })
})
