import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { bundleStyles } from '../scripts/bundle-styles.mjs'
import { brokenImports, lostEntries, publishedTypes, typesFor } from '../scripts/entries.mjs'
import pkg from '../package.json' with { type: 'json' }

const scratch = join(import.meta.dirname, '..', '.vitest')
const made: string[] = []

function folder(files: Record<string, string>): string {
  mkdirSync(scratch, { recursive: true })
  const dir = mkdtempSync(join(scratch, 'build-'))
  made.push(dir)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text)
  }
  return dir
}

afterEach(() => {
  made.splice(0).forEach(dir => rmSync(dir, { recursive: true, force: true }))
})

describe('the style bundle', () => {
  const parts = { 'parts/a.css': '@import "./b.css";\n.a { color: red }\n', 'parts/b.css': '.b { color: blue }\n' }

  it('is the same with any quotes, line ends and nesting', () => {
    const flat = folder({ ...parts, 'index.css': '@import \'./parts/b.css\';\n.a { color: red }\n' })
    const nested = folder({ ...parts, 'index.css': '@import "./parts/a.css";\r\n' })
    expect(bundleStyles(join(nested, 'index.css'))).toBe(bundleStyles(join(flat, 'index.css')))
  })

  it('stops on a file that is not there', () => {
    const dir = folder({ 'index.css': '@import "./lost.css";' })
    expect(() => bundleStyles(join(dir, 'index.css'))).toThrow()
  })
})

describe('published types', () => {
  it('point to files that TypeScript finds in the package, whatever the form of the import', () => {
    const code = [
      'import type { A } from \'./a.ts\';',
      'export * from "../b.ts";',
      'declare const lazy: typeof import("./c.vue");',
      'export type Text = "./d.ts";',
      'import { ref } from \'vue\';',
      'import en from \'../locales/en.json\';',
      'export type Key = keyof typeof en;',
    ].join('\n')
    expect(publishedTypes(code, () => ({ close: 'Close', nested: { deep: 1 } })).split('\n')).toEqual([
      'import type { A } from \'./a.js\';',
      'export * from "../b.js";',
      'declare const lazy: typeof import("./c.vue.js");',
      'export type Text = "./d.ts";',
      'import { ref } from \'vue\';',
      'declare const en: { "close": string; "nested": { "deep": number } };',
      'export type Key = keyof typeof en;',
    ])
  })

  it('name the file that lost its neighbour or its entry', () => {
    const dir = folder({ 'dist/index.js': 'export * from \'./gone.js\'', 'dist/index.d.ts': 'export * from \'./here.js\'', 'dist/here.d.ts': 'export {}' })
    const files = [join(dir, 'dist/index.js'), join(dir, 'dist/index.d.ts')]
    expect(brokenImports(files, '.js', path => [path])).toEqual([`${files[0]} → ./gone.js`])
    expect(brokenImports(files, '.d.ts', typesFor)).toEqual([])
    expect(lostEntries(dir, { '.': { types: './dist/index.d.ts', import: './dist/index.js' }, './all': { import: './dist/all.js' }, './c/*': './dist/c/*.js' })).toEqual(['./all → ./dist/all.js'])
  })
})

describe('the entries of the package', () => {
  it('open the public components only', () => {
    expect(pkg.exports['./components/*']).toEqual({ types: './dist/entries/*.d.ts', import: './dist/entries/*.js' })
    expect(Object.keys(pkg.exports).filter(name => name.includes('*'))).toEqual(['./components/*'])
  })
})
