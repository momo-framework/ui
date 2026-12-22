import { describe, expect, it } from 'vitest'
import { cssOf, fitting, layoutsOf, remsOf, unmeasuredStyles, weightOf, widthsOf } from '../src/components/DataTable/layout.ts'

describe('table layout with a root font size of its own', () => {
  const columns = [{ key: 'name', width: '160px' }, { key: 'note', min: '10rem', priority: 1 }]

  it('keeps pixels as pixels at any root size', () => {
    const [all] = layoutsOf(columns, 0)
    expect(all!.need).toEqual({ rem: 10, px: 160 })
    expect(remsOf(all!.need, 16)).toBe(20)
    expect(remsOf(all!.need, 20)).toBe(18)
    expect(fitting(layoutsOf(columns, 0), 18, 20).gone).toEqual([])
    expect(fitting(layoutsOf(columns, 0), 18, 16).gone).toHaveLength(1)
    expect(fitting(layoutsOf(columns, 0), 17, 24).gone).toEqual([])
    expect(cssOf({ rem: 10, px: 160 })).toBe('calc(10rem + 160px)')
    expect(cssOf({ rem: 0, px: 160 })).toBe('160px')
    expect(unmeasuredStyles(layoutsOf(columns, 0), 0, 't')).toContain('(min-width: calc(10rem + 160px))')
  })

  it('drops weights that are not positive and finite', () => {
    expect([2, -1, Number.POSITIVE_INFINITY, Number.NaN, undefined, 0].map(grow => weightOf({ key: 'a', grow }))).toEqual([2, 0, 0, 0, 0, 0])
    const widths = widthsOf(layoutsOf([{ key: 'a', grow: 2 }, { key: 'b', grow: -1 }, { key: 'c', grow: Number.POSITIVE_INFINITY }], 0)[0]!, 0, '600px')
    expect([...widths.values()].join(' ')).not.toMatch(/NaN|-0\.|Infinity/)
    expect(widths.get('a')).toContain('* 1)')
    expect(widths.get('b')).toBe('8rem')
  })

  it('keeps the visible and hidden order of many columns', () => {
    const many = Array.from({ length: 500 }, (_, index) => ({ key: `c${index}`, priority: index % 7 }))
    const layouts = layoutsOf(many, 1)
    const last = layouts.at(-1)!
    expect(last.shown.map(column => column.key)).toEqual(many.filter(column => !column.priority).map(column => column.key))
    expect(last.gone.map(column => column.key)).toEqual(many.filter(column => column.priority).map(column => column.key))
  })
})
