import { describe, expect, it } from 'vitest'
import { momoStyles, stylesFor } from '../bin/styles/index.mjs'
import { needOf, topLevel } from '../scripts/style-needs.mjs'

const known = new Set(['m-a', 'm-b', 'm-c'])

const rule = (selector: string, body: string, wrap = ['@layer momo.components']) => ({ wrap, rule: topLevel(selector).map(item => [item, needOf(item, known)] as const), body })

const book = {
  components: { A: ['m-a'], B: ['m-b'], Both: ['m-a', 'm-b'] },
  chunks: [
    { wrap: [], css: '@layer momo.tokens,momo.components' },
    rule('*', 'margin:0', ['@layer momo.reset']),
    rule('.m-a,.m-b:hover', 'color:red'),
    rule(':is(.m-a,.m-c)>svg', 'color:blue', ['@layer momo.components', '@media print']),
    rule('.m-b [data-part="x,y"]', 'animation:turn 1s'),
    { wrap: ['@layer momo.components'], css: '@keyframes turn{to{rotate:1turn}}', keyframes: 'turn' },
  ],
}
const pick = (...names: string[]) => (stylesFor as (names: string[], from: unknown) => string)(names, book)

describe('styles of some components', () => {
  it('keeps the base and the rules of the named components, without the selectors of others', () => {
    expect(pick('A')).toBe('@layer momo.tokens,momo.components;@layer momo.reset{*{margin:0}}@layer momo.components{.m-a{color:red}@media print{:is(.m-a,.m-c)>svg{color:blue}}}')
    expect(pick('B')).toBe('@layer momo.tokens,momo.components;@layer momo.reset{*{margin:0}}@layer momo.components{.m-b:hover{color:red}.m-b [data-part="x,y"]{animation:turn 1s}@keyframes turn{to{rotate:1turn}}}')
  })

  it('writes one order whatever the order of the names', () => {
    expect(pick('B', 'A')).toBe(pick('A', 'B'))
    expect(pick('A', 'B', 'A')).toBe(pick('Both'))
  })

  it('names a component the kit does not have', () => {
    expect(() => pick('A', 'Knob')).toThrow('Momo UI has no component Knob')
  })

  it('reads what a selector needs: a class outside, one of a group, nothing of a negation', () => {
    expect(needOf('.m-a:not(.m-b) .own', known)).toEqual(['m-a'])
    expect(needOf('.m-a:has(> :is(button, .m-b))', known)).toEqual(['m-a'])
    expect(needOf(':where(.m-a .m-b, .m-c)[data-x]', known)).toEqual([[['m-a', 'm-b'], ['m-c']]])
  })

  it('answers Vite only for its own module', () => {
    const plugin = momoStyles({ components: [] })
    expect(plugin.resolveId('./other.css')).toBeUndefined()
    expect(plugin.resolveId('virtual:momo-ui/styles.css')).toBe('\0virtual:momo-ui/styles.css')
    expect(plugin.load('other')).toBeUndefined()
  })
})
