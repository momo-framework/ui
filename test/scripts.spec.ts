import { describe, expect, it } from 'vitest'
import { known } from '../scripts/release-state.mjs'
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
