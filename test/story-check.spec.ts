import { afterEach, describe, expect, it, vi } from 'vitest'
import { compareScreenshots } from '../scripts/check-screenshots.mjs'
import { watchStory } from './story-check.ts'

afterEach(() => vi.restoreAllMocks())

describe('the watch over a story', () => {
  it('gives console.warn back after a crooked story, a broken check and a warning', () => {
    const quiet = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { warn } = console
    expect(() => watchStory().end(() => ['material: icon off'])).toThrow('crooked in some theme:\nmaterial: icon off')
    expect(console.warn).toBe(warn)
    expect(() => watchStory().end(() => {
      throw new Error('no page')
    })).toThrow('no page')
    expect(console.warn).toBe(warn)
    const noisy = watchStory()
    console.warn('[Vue warn]: lost prop\n at <App>')
    expect(() => noisy.end(() => [])).toThrow('made Vue warn: [Vue warn]: lost prop')
    expect(quiet).toHaveBeenCalledTimes(1)
    expect(() => watchStory().end(() => [])).not.toThrow()
  })
})

describe('the screenshots of the stories', () => {
  const index = { entries: { a: { id: 'button--solid', type: 'story' }, b: { id: 'map--live', type: 'story', tags: ['no-visual'] }, c: { id: 'intro--docs', type: 'docs' } } }

  it('are one per story and scheme, named after it', () => {
    expect(compareScreenshots(index, ['button-solid-light-chromium-linux.png', 'button-solid-dark-chromium-linux.png'])).toEqual({ count: 2, missing: [], extra: [] })
  })

  it('that are missing or left over are named', () => {
    expect(compareScreenshots(index, ['button-solid-dark-chromium-linux.png', 'button-gone-dark-chromium-linux.png', 'map-live-light-chromium-linux.png']))
      .toEqual({ count: 2, missing: ['button-solid-light'], extra: ['button-gone-dark', 'map-live-light'] })
  })
})
