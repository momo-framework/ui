import { describe, expect, it } from 'vitest'
import { problemsOf, reportOf, targetsOf } from '../.github/actions/release/check-pack.mjs'
import { known } from '../.github/actions/release/state.mjs'
import { removedFrom, sortedUnions } from '../scripts/api-lines.mjs'
import { changeOf, percentile, summaryOf } from '../bench/numbers.mjs'
import { compare, growth, heavyParts, overLimit } from '../scripts/sizes.mjs'

describe('the release check', () => {
  const missing = /\bE404\b/

  it('tells a version that is out from one that is not', () => {
    expect(known({ status: 0, stdout: '0.21.0\n', stderr: '' }, missing)).toBe(true)
    expect(known({ status: 0, stdout: '', stderr: '' }, missing)).toBe(false)
    expect(known({ status: 1, stdout: '', stderr: 'npm error code E404' }, missing)).toBe(false)
  })

  it('stops on a timeout or a refused login instead of publishing', () => {
    expect(() => known({ status: 1, stdout: '', stderr: 'npm error code E401' }, missing)).toThrow('E401')
    expect(() => known({ status: 1, stdout: '', stderr: 'npm error code ETIMEDOUT' }, missing)).toThrow('ETIMEDOUT')
    expect(() => known({ status: null, stdout: '', stderr: '' }, missing)).toThrow('null')
  })
})

describe('the size check', () => {
  const now = { Button: { gzip: 120, modules: { 'a.js': 30, 'b.js': 10 } }, New: { gzip: 5, modules: {} } }

  it('shows the change of each point and the modules it came from', () => {
    expect(growth({ 'a.js': 10, 'c.js': 5 }, { 'a.js': 30 })).toEqual([['a.js', 20], ['c.js', -5]])
    expect(compare({ Button: { gzip: 100, modules: { 'a.js': 10, 'b.js': 10 } } }, now, { Button: 200, New: 10 })).toEqual([
      'Button: 120 B gzip of 200 B (+20 B)',
      '  a.js +20 B before minification',
      'New: 5 B gzip of 10 B (new)',
    ])
  })

  it('names what is over the limit, its weight and by how much', () => {
    expect(overLimit(now, { Button: 100, New: 10 })).toEqual(['Button: 120 B gzip, 20 B over 100 B'])
    expect(heavyParts([['a.js', 5], ['b.js', 12]], 10)).toEqual(['b.js: 12 B gzip, 2 B over 10 B'])
  })
})

describe('the check of the archive', () => {
  const manifest = {
    files: ['dist'],
    main: './dist/index.js',
    exports: { '.': { types: './dist/index.d.ts', import: './dist/index.js' }, './parts/*': './dist/parts/*.js', './package.json': './package.json' },
  }
  const files = ['LICENSE', 'README.ru.md', 'dist/index.d.ts', 'dist/index.js', 'dist/parts/a.js', 'package.json'].map(path => ({ path }))
  const limits = { size: 100, files: 10 }

  it('reads the answer of npm of any version', () => {
    const report = { size: 1, entryCount: 0, files: [] }
    expect([[report], report, { '@momo-framework/ui': report }].map(answer => reportOf(JSON.stringify(answer)))).toEqual([report, report, report])
  })

  it('lets a good archive through', () => {
    expect(targetsOf(manifest)).toEqual(['dist/index.d.ts', 'dist/index.js', 'dist/parts/*.js', 'package.json'])
    expect(problemsOf({ size: 100, entryCount: 6, files }, manifest, limits)).toEqual([])
  })

  it('stops a heavy archive, a lost entry, a source map and a file that got in by accident', () => {
    const wrong = [...files.filter(({ path }) => !path.startsWith('dist/parts')), { path: 'dist/index.js.map' }, { path: 'src/index.ts' }]
    expect(problemsOf({ size: 101, entryCount: 11, files: wrong }, manifest, limits)).toEqual([
      'the archive is 101 B, 1 B over 100 B',
      'the archive holds 11 files, 1 over 10',
      'package.json points at dist/parts/*.js, and the archive has no such file',
      'dist/index.js.map is a source map: the sources stay in the repository under the tag of the release',
      'src/index.ts is outside of "files" of package.json',
    ])
  })
})

describe('the snapshot of the public surface', () => {
  it('names the lines that are gone', () => {
    expect(removedFrom('entry . value a\nentry . value b\n', 'entry . value b\nentry . value c\n')).toEqual(['entry . value a'])
  })

  it('writes the names of a union in one order', () => {
    expect(sortedUnions('Record<"b" | "a", 1> | "d" | "c" | undefined')).toBe('Record<"a" | "b", 1> | "c" | "d" | undefined')
  })
})

describe('the numbers of the benchmarks', () => {
  it('takes the value below which the share of the runs stays', () => {
    const values = Array.from({ length: 45 }, (_, at) => 45 - at)
    expect([percentile(values, 0.5), percentile(values, 0.95), percentile([], 0.5)]).toEqual([23, 43, 0])
    expect(summaryOf([1.234, 2])).toEqual({ runs: 2, p50: 1.23, p95: 2, max: 2 })
  })

  it('compares two runs by the median', () => {
    const run = (p50: number) => ({ runs: 1, p50, p95: p50 * 2, max: p50 * 2 })
    expect(changeOf({ table: run(10) }, { table: run(8), tree: run(1) })).toEqual(['table: 10 / 20 → 8 / 16 ms, p50 -20%', 'tree: 1 / 2 ms, new'])
    expect(changeOf({ table: run(10) }, { table: run(11) })).toEqual(['table: 10 / 20 → 11 / 22 ms, p50 +10%'])
  })
})
