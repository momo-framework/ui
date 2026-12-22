import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { buildIcons, iconsSource } from '../bin/icons/index.mjs'

const root = join(import.meta.dirname, '..')
const made: string[] = []

const line = '<path stroke-width="2" d="M5 12h14"/>'
const set = {
  width: 24,
  height: 24,
  icons: { minus: { body: line }, thin: { body: line.replace('"2"', '"1.5"') }, wide: { body: line, width: 32 }, quoted: { body: 'it\'s' } },
  aliases: { line: { parent: 'minus' }, lost: { parent: 'nothing' } },
}
const list = (icons: Record<string, string>) => ({ set: 'demo', export: 'ICONS', icons })

function app(icons: Record<string, string>): string {
  mkdirSync(join(root, '.vitest'), { recursive: true })
  const dir = mkdtempSync(join(root, '.vitest', 'icons-'))
  made.push(dir)
  mkdirSync(join(dir, 'src'))
  writeFileSync(join(dir, 'package.json'), '{}')
  writeFileSync(join(dir, 'src', 'icons.json'), JSON.stringify({ ...list(icons), set: '@iconify-json/lucide' }))
  return dir
}

afterEach(() => made.splice(0).forEach(dir => rmSync(dir, { recursive: true, force: true })))

describe('momo-ui-icons', () => {
  it('writes only the icons of the list, also by their second names', () => {
    expect(iconsSource(list({ rule: 'line' }), set)).toBe(`import type { IconData } from '@momo-framework/ui'

export const ICONS = {
  rule: {
    viewBox: '0 0 24 24',
    body: '${line}',
  },
} satisfies Record<string, IconData>
`)
  })

  it('stops on a name that is not there and on icons of different size or weight', () => {
    expect(() => iconsSource(list({ a: 'nope' }), set)).toThrow('demo has no icon nope')
    expect(() => iconsSource(list({ a: 'lost' }), set)).toThrow('demo has no icon lost')
    expect(() => iconsSource(list({ 'a-b': 'minus' }), set)).toThrow('a-b is not a name')
    expect(() => iconsSource(list({ a: 'quoted' }), set)).toThrow('quoted has a quote')
    expect(() => iconsSource(list({ a: 'minus', b: 'wide' }), set)).toThrow('differ in viewBox: 0 0 24 24 (minus), 0 0 32 24 (wide)')
    expect(() => iconsSource(list({ a: 'minus', b: 'thin' }), set)).toThrow('differ in stroke: 2 (minus), 1.5 (thin)')
  })

  it('finds a file that no longer matches the list', () => {
    const dir = app({ close: 'x', open: 'plus' })
    expect(() => buildIcons(dir, { check: true })).toThrow('is not what')
    expect(buildIcons(dir)).toContain('2 icons')
    expect(buildIcons(dir, { check: true })).toContain('up to date')
    const code = join(dir, 'src', 'icons.ts')
    writeFileSync(code, readFileSync(code, 'utf8').replace('stroke-width="2"', 'stroke-width="1"'))
    expect(() => buildIcons(dir, { check: true })).toThrow('run momo-ui-icons')
    rmSync(join(dir, 'src', 'icons.json'))
    expect(() => buildIcons(dir)).toThrow('icons.json is missing')
  })
})
