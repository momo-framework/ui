import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as motion from '@momo-framework/motion'
import { catalog } from '../src/catalog.ts'
import * as dates from '../src/dates.ts'
import * as vitals from '../src/vitals.ts'
import * as index from '../src/index.ts'
import * as rules from '../src/rules.ts'
import * as times from '../src/times.ts'

const root = join(import.meta.dirname, '..')
const skill = join(root, 'skills', 'momo-ui')
const componentsDir = join(root, 'src', 'components')
const kit = { ...index, ...dates, ...rules, ...times, ...vitals }
const own = catalog.filter(entry => entry.public && entry.entry.startsWith('.')).map(entry => entry.name).sort()
const fileOf = (name: string) => join(root, 'src', catalog.find(entry => entry.name === name)!.entry)
const markdownIn = (folder: string) => readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.md')).map(file => basename(file, '.md')).sort()
const notes = markdownIn(componentsDir)
const functionNotes = markdownIn(join(skill, 'functions'))
const composables = Object.keys(kit).filter(name => /^use[A-Z]/.test(name)).filter(name => !(name in motion)).sort()

describe('the numbers in the docs', () => {
  it.each(['README.md', 'README.ru.md', 'README.hy.md', 'stories/Introduction.mdx'])('%s counts the components of the kit itself', (file) => {
    const counts = [...readFileSync(join(root, file), 'utf8').matchAll(/(\d+) (?:components|компонент|կոմպոնենտ)/g)].map(match => Number(match[1]))
    expect(counts.length).toBeGreaterThan(0)
    expect(new Set(counts)).toEqual(new Set([own.length]))
  })
})

describe('the skill of the kit', () => {
  it('has notes for every component of the kit and for nothing else', () => {
    expect(notes).toEqual(own)
  })

  it('opens every note with a one-line summary', () => {
    const bad = notes.filter((name) => {
      const first = readFileSync(`${fileOf(name)}.md`, 'utf8').split('\n')[0] ?? ''
      return first.trim() === '' || first.startsWith('#') || first.startsWith('-')
    })
    expect(bad).toEqual([])
  })

  it('has a name, a description and the place of the component index in SKILL.md', () => {
    const text = readFileSync(join(skill, 'SKILL.md'), 'utf8')
    expect(text).toMatch(/^---\nname: momo-ui\ndescription: .{80,}\n---\n/)
    expect(text).toContain('{{components}}')
    expect(text).toContain('{{functions}}')
  })

  it('names in the notes only props the component has', () => {
    const missing: string[] = []
    for (const name of notes) {
      const code = readFileSync(`${fileOf(name)}.vue`, 'utf8')
      const note = readFileSync(`${fileOf(name)}.md`, 'utf8')
      for (const [, prop] of note.matchAll(/v-model:(\w+)/g)) {
        if (!new RegExp(`defineModel[^(]*\\(\\s*'${prop}'`).test(code) && !code.includes(`'update:${prop}': [`)) {
          missing.push(`${name}: v-model:${prop}`)
        }
      }
    }
    expect(missing).toEqual([])
  })

  it('has a note for every composable of the kit and only for exports of the kit', () => {
    expect(composables.filter(name => !functionNotes.includes(name))).toEqual([])
    expect(functionNotes.filter(name => !(name in kit))).toEqual([])
  })

  it('opens every function note with a one-line summary', () => {
    const bad = functionNotes.filter((name) => {
      const first = readFileSync(join(skill, 'functions', `${name}.md`), 'utf8').split('\n')[0] ?? ''
      return first.trim() === '' || first.startsWith('#') || first.startsWith('-')
    })
    expect(bad).toEqual([])
  })

  it('ships the installer with the package', () => {
    expect(existsSync(join(root, 'bin', 'momo-ui-skills.mjs'))).toBe(true)
  })
})
