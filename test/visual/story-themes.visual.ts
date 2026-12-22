import { afterEach, describe, expect, it } from 'vitest'
import { crookedIn, themeCount } from '../story-themes.ts'

afterEach(() => {
  document.body.innerHTML = ''
  document.getElementById('momo-tokens')?.remove()
})

const draw = (html: string) => {
  document.body.innerHTML = html
  document.head.append(Object.assign(document.createElement('style'), { id: 'momo-tokens', textContent: ':root { --m-control-height-md: 1px }' }))
}

describe('the geometry of a story', () => {
  it('is measured in every preset and density, and a crooked icon is named in each', () => {
    document.documentElement.dataset.preset = 'material'
    draw('<button style="display:flex;padding:0;width:40px;height:40px"><svg class="m-icon" style="width:10px;height:10px;margin:0"></svg></button>')
    const faults = crookedIn(document)
    expect(themeCount()).toBe(69)
    expect(new Set(faults.map(fault => fault.split(':')[0])).size).toBe(69)
    expect([document.adoptedStyleSheets.length, document.documentElement.dataset.preset, (document.getElementById('momo-tokens') as HTMLStyleElement).disabled]).toEqual([0, 'material', false])
  })

  it('compares a control with the height of the theme, not with the one of the page', () => {
    draw('<span class="m-input" data-size="md" style="display:block;height:7px"></span>')
    expect(crookedIn(document)).toHaveLength(69)
  })

  it('is skipped for a story with nothing to measure', () => {
    draw('<p>Text</p>')
    expect(crookedIn(document)).toEqual([])
  })
})
