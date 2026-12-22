import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import * as motion from '@momo-framework/motion'
import { describe, expect, it } from 'vitest'
import { specifiersOf } from '../scripts/entries.mjs'
import { components } from '../src/all.ts'
import { catalog } from '../src/catalog.ts'
import * as kit from '../src/components.ts'
import * as conversation from '../src/conversation.ts'
import * as index from '../src/index.ts'

const root = join(import.meta.dirname, '..')
const source = join(root, 'src')
const filesIn = (folder: string) => readdirSync(folder, { recursive: true, encoding: 'utf8' }).map(file => join(folder, file))
const own = catalog.filter(entry => entry.entry.startsWith('.'))
const names = (list: typeof own) => list.map(entry => entry.name).sort()

describe('the catalogue of components', () => {
  it('names every component file once, public or not', () => {
    const files = filesIn(join(source, 'components')).filter(file => file.endsWith('.vue')).map(file => `./${relative(source, file).replace(/\.vue$/, '')}`)
    expect(own.map(entry => entry.entry).sort()).toEqual(files.sort())
    expect(new Set(names([...catalog])).size).toBe(catalog.length)
  })

  it('matches the exports, the full install and the components of motion', () => {
    const shown = own.filter(entry => entry.public)
    expect(Object.keys(kit).sort()).toEqual(names(shown.filter(entry => entry.group !== 'conversation')))
    expect(Object.keys(conversation).sort()).toEqual(names(shown.filter(entry => entry.group === 'conversation')))
    expect(Object.keys(components).sort()).toEqual(names(catalog.filter(entry => entry.public)))
    expect(catalog.filter(entry => entry.group === 'motion').every(entry => entry.name in motion)).toBe(true)
    expect(Object.keys(index).filter(name => name in motion || name in conversation)).toEqual([])
  })

  it('has a story for every public component', () => {
    const stories = filesIn(join(root, 'stories')).filter(file => file.endsWith('.ts')).map(file => readFileSync(file, 'utf8')).join('\n')
    expect(catalog.filter(entry => entry.public && !new RegExp(`\\b${entry.name}\\b`).test(stories)).map(entry => entry.name)).toEqual([])
  })
})

function importsOf(file: string): string[] {
  const text = readFileSync(file, 'utf8')
  const code = file.endsWith('.vue') ? [...text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1]).join('\n') : text
  const typeOnly = new Set([...code.matchAll(/(?:import|export) type [^']*?from '([^']+)'/g)].map(match => match[1]!).filter(path => !new RegExp(`(?:import|export) (?!type )[^']*?from '${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`).test(code)))
  return specifiersOf(code).map(found => found.text).filter(path => !typeOnly.has(path))
}

const local = (file: string) => importsOf(file).filter(path => path.startsWith('.')).map(path => resolve(dirname(file), path)).filter(path => /\.(?:vue|ts)$/.test(path))

describe('imports inside the kit', () => {
  const files = filesIn(source).filter(file => /\.(?:vue|ts)$/.test(file) && existsSync(file))
  const graph = new Map(files.map(file => [file, local(file)]))

  it('form no circle and never go through an entry of the package', () => {
    const circles: string[] = []
    const done = new Set<string>()
    const walk = (file: string, path: string[]) => {
      if (path.includes(file)) {
        circles.push([...path.slice(path.indexOf(file)), file].map(at => relative(source, at)).join(' → '))
        return
      }
      if (!done.has(file)) {
        graph.get(file)?.forEach(next => walk(next, [...path, file]))
        done.add(file)
      }
    }
    files.forEach(file => walk(file, []))
    expect(circles).toEqual([])
    const entries = ['index.ts', 'all.ts', 'conversation.ts'].map(file => join(source, file))
    expect(files.filter(file => !entries.includes(file) && graph.get(file)!.some(path => entries.includes(path)))).toEqual([])
  })

  it('keep the pure part free of Vue and of the page', () => {
    const reached = new Set<string>()
    const visit = (file: string) => {
      if (!reached.has(file)) {
        reached.add(file)
        graph.get(file)?.forEach(visit)
      }
    }
    ;[...['dates', 'times', 'rules', 'vitals', 'catalog'].map(name => join(source, `${name}.ts`)), ...filesIn(join(source, 'lib'))].forEach(visit)
    expect([...reached].flatMap(file => importsOf(file).filter(path => !path.startsWith('.')))).toEqual([])
    expect([...reached].filter(file => !/\/(?:lib|locales)\/|\/(?:dates|times|rules|vitals|catalog)\.ts$/.test(file))).toEqual([])
  })

  it('let Node lay out a month and read a date with nothing installed', () => {
    const code = `
      const { monthGrid, parseDate, firstDayOf } = await import(${JSON.stringify(join(source, 'lib/dates.ts'))})
      console.log(JSON.stringify([typeof document, monthGrid('2026-12-01', 1)[0][0], parseDate('22.12.2026', 'ru'), firstDayOf('ru')]))`
    expect(JSON.parse(execFileSync(process.execPath, ['--input-type=module', '--experimental-strip-types', '--no-warnings', '-e', code], { encoding: 'utf8' }))).toEqual(['undefined', '2026-11-30', '2026-12-22', 1])
  })
})
