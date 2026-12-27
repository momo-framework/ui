import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import MomoUI, { controlSizes, ThemeScope } from '../src/index.ts'
import { allCss, sheet } from './sheets.ts'

const css = allCss

const CONTROLS = ['m-button', 'm-input', 'm-segmented', 'm-pin-input', 'm-tags-input', 'm-textarea']

function heightOf(block: string, size: string): string | undefined {
  const selector = `(?:\\.${block}|:is\\([^)]*\\.${block}\\b[^)]*\\))`
  const own = new RegExp(`${selector}\\[data-size='${size}'\\][^{]*\\{[^}]*--_h:\\s*([^;]+);`).exec(css)
  if (own) {
    return own[1]!.trim()
  }
  const base = new RegExp(`${selector}\\s*\\{[^}]*--_h:\\s*([^;]+);`).exec(css)
  return size === 'md' ? base?.[1]!.trim() : undefined
}

describe('one height for every control', () => {
  it.each(controlSizes)('gives every control the height of the scale at size %s', (size) => {
    const heights = Object.fromEntries(CONTROLS.map(block => [block, heightOf(block, size)]))
    expect(heights).toEqual(Object.fromEntries(CONTROLS.map(block => [block, `var(--m-control-height-${size})`])))
  })

  it('gives the trigger of a select the height of the scale', () => {
    for (const size of controlSizes) {
      const rule = size === 'md' ? /\.m-select > \[data-part='trigger'\] \{[^}]*--_h:\s*([^;]+);/ : new RegExp(`\\.m-select\\[data-size='${size}'\\] > \\[data-part='trigger'\\] \\{[^}]*--_h:\\s*([^;]+);`)
      expect(rule.exec(css)?.[1]?.trim(), size).toBe(`var(--m-control-height-${size})`)
    }
  })

  it('never derives the height of a control from padding', () => {
    const blocks = [...css.matchAll(/\.(m-button|m-input|m-segmented|m-pin-input)\b[^{]*\{([^}]*)\}/g)]
    expect(blocks.filter(([, , body]) => /height:\s*var\(--_h\)/.test(body!) && /padding-block|padding:\s*var\(--m-space/.test(body!)).map(([rule]) => rule)).toEqual([])
  })
})

describe('the close button of a dialog', () => {
  it('is a square of the large control with the large icon, its icon stays on the edge of the header', () => {
    const rule = /\.m-dialog \[data-scope='dialog'\]\[data-part='close'\] \{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toContain('inline-size: var(--m-control-height-lg);')
    expect(rule).toContain('block-size: var(--m-control-height-lg);')
    expect(rule).toContain('font-size: var(--m-control-icon-size-lg);')
    expect(rule).toContain('margin-inline: calc((var(--m-control-icon-size-lg) - var(--m-control-height-lg)) / 2);')
    expect(rule).toContain('margin-block: calc((var(--m-font-size-xl) * var(--m-font-leading-tight) - var(--m-control-height-lg)) / 2);')
  })
})

describe('reset', () => {
  it('lives in the lowest layer and can be turned off from the root', () => {
    const reset = sheet('reset.css')
    expect(reset.startsWith('@layer momo.reset, momo.tokens, momo.components, momo.preset;')).toBe(true)
    expect(reset).toContain('@scope (:root:not([data-m-reset=\'off\']))')
    expect(sheet('index.css').split('\n')[0]).toBe('@import \'./reset.css\';')
  })

  it('does not hide the focus ring or swallow the clicks of disabled controls', () => {
    const reset = sheet('reset.css')
    expect(reset).not.toMatch(/outline:\s*(none|0)/)
    expect(reset).not.toMatch(/pointer-events:\s*none/)
  })

  it('is turned off by the plugin option', () => {
    mount(ThemeScope, { global: { plugins: [[MomoUI, { preset: false, reset: false }]] as never } })
    expect(document.documentElement.dataset.mReset).toBe('off')
    delete document.documentElement.dataset.mReset
  })
})
