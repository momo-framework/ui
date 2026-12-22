import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { longArmenian, overflowing, tightIn } from '../story-fit.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const resize = (width: number) => page.viewport(width, 1200)

describe('the room of a story', () => {
  it('names an element that leaves a narrow page and a text that is cut, and spares a region that scrolls', async () => {
    document.body.innerHTML = `
      <div class="sb-momo">
        <div class="wide" style="width: 500px">Wide</div>
        <div style="overflow-x: auto"><div style="width: 900px">Scrolls</div></div>
        <p class="cut" style="width: 40px; overflow: hidden; white-space: nowrap">A long sentence</p>
        <p style="width: 40px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis">A long sentence</p>
      </div>`
    const faults = await tightIn(document, resize, 800)
    expect(faults).toContain('320 px: div wide leaves the page')
    expect(faults).toContain('640 px, text at 200%: p cut cuts its text')
    expect(faults.join()).not.toContain('640 px, text at 200%: div wide')
    expect(document.querySelector('.cut')?.textContent).toBe('A long sentence')
    expect([innerWidth, document.documentElement.style.fontSize]).toEqual([800, ''])
  })

  it('finds nothing where everything fits, and leaves a page without a story alone', async () => {
    document.body.innerHTML = '<div class="sb-momo"><p>Fits</p></div>'
    expect(await tightIn(document, resize, 800)).toEqual([])
    document.body.innerHTML = '<div style="width: 5000px">No story</div>'
    expect(await tightIn(document, resize, 800)).toEqual([])
    expect(overflowing(document)).toHaveLength(1)
  })

  it('writes longer Armenian words and keeps numbers and short words', () => {
    const text = longArmenian('Book a visit at 10:30')
    expect(text).toMatch(/^[ա-և]{6} a [ա-և]{7} at 10:30$/)
  })
})
