import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { Input, PinInput, TagsInput, Textarea } from '../../src/index.ts'

const root = document.documentElement
const styleOf = (selector: string) => getComputedStyle(document.querySelector(selector)!)

afterEach(() => {
  delete root.dataset.mReset
  document.body.replaceChildren()
})

describe('the reset of the page', () => {
  it('reaches the root element and leaves it alone when it is off', () => {
    document.body.innerHTML = '<a href="#">Link</a>'
    const highlight = () => styleOf('a').getPropertyValue('-webkit-tap-highlight-color')
    expect(highlight()).toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(root).getPropertyValue('interpolate-size')).toBe('allow-keywords')
    root.dataset.mReset = 'off'
    expect(highlight()).not.toBe('rgba(0, 0, 0, 0)')
  })

  it('keeps a long word inside a column', () => {
    const word = 'word'.repeat(60)
    document.body.innerHTML = `<div id="column" style="display: grid; width: 200px"><section><h2>${word}</h2><p>${word}</p><ul><li><span>${word}</span></li></ul></section></div>`
    expect(document.querySelector('#column')!.scrollWidth).toBe(200)
  })

  it('taps a control without a delay and without selecting its text', () => {
    document.body.innerHTML = '<button id="plain">Save</button><p id="text">Text</p><div class="m-card"><button id="inside">Save</button></div>'
    expect(styleOf('#plain').touchAction).toBe('manipulation')
    expect(styleOf('#plain').userSelect).toBe('none')
    expect(styleOf('#text').userSelect).toBe('auto')
    root.dataset.mReset = 'off'
    expect(styleOf('#plain').touchAction).toBe('auto')
    expect(styleOf('#inside').touchAction).toBe('manipulation')
    expect(styleOf('#inside').userSelect).toBe('none')
  })

  it('writes in fields at 16 pixels where the phone would zoom the page', () => {
    const rules: CSSSupportsRule[] = []
    const collect = (list: CSSRuleList) => [...list].forEach((rule) => {
      if (rule instanceof CSSSupportsRule && rule.conditionText.includes('touch-callout')) {
        rules.push(rule)
      }
      else if ('cssRules' in rule) {
        collect((rule as CSSGroupingRule).cssRules)
      }
    })
    ;[...document.styleSheets].forEach(sheet => collect(sheet.cssRules))
    expect(rules).toHaveLength(2)
    const phone = document.createElement('style')
    phone.textContent = `@layer momo.components { ${rules.flatMap(rule => [...rule.cssRules]).map(rule => rule.cssText).join('\n')} }`
    document.head.append(phone)
    const wrapper = mount(defineComponent({ render: () => [h(Input, { size: 'sm' }), h(Textarea, { size: 'sm' }), h(TagsInput, { size: 'sm' }), h(PinInput)] }), { attachTo: document.body })
    const sizes = [...document.querySelectorAll('input, textarea')].map(field => Number.parseFloat(getComputedStyle(field).fontSize))
    expect(sizes.length).toBeGreaterThan(3)
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16)
    wrapper.unmount()
    phone.remove()
  })
})
