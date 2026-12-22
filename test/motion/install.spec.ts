import { useMotionSettings } from '@momo-framework/motion'
import { smoothScroll, startSmoothScroll, stopSmoothScroll, useSmoothScroll } from '@momo-framework/motion/smooth'
import { loadScroll } from '@momo-framework/motion/gsap'
import { afterAll, afterEach, describe, expect, it } from 'vitest'
import { createApp } from 'vue'
import { registerAll } from '../../src/all.ts'
import { install } from '../../src/index.ts'

const app = () => createApp({ render: () => null })

afterAll(async () => {
  (await loadScroll()).ScrollTrigger.disable(false, true)
})

afterEach(() => {
  stopSmoothScroll()
})

describe('motion of the kit', () => {
  it('is on by default: overlays, no global components or directives, no smooth scroll', () => {
    const host = app()
    expect(install(host, { preset: false }).motion).toEqual({})
    expect(host.directive('reveal')).toBeUndefined()
    expect(host.component('Motion')).toBeUndefined()
    const whole = app()
    registerAll(whole, { prefix: 'X' })
    expect(['reveal', 'parallax', 'magnetic'].every(name => whole.directive(name))).toBe(true)
    expect(['XMotion', 'XMotionGroup', 'XMessage', 'XButton'].every(name => whole.component(name))).toBe(true)
    expect(useSmoothScroll().lenis.value).toBeNull()
  })

  it('takes speed, reduced motion, own presets, overlay presets and smooth scroll', async () => {
    const host = app()
    const config = install(host, { preset: false, motion: { speed: 2, reducedMotion: 'none', presets: { mine: { from: { opacity: 0 } } }, overlays: { menu: 'mine', dialog: false }, smooth: smoothScroll() } })
    expect(config.motion).toEqual({ menu: 'mine', dialog: false })
    expect(host.runWithContext(() => useMotionSettings())).toMatchObject({ speed: 2, reducedMotion: 'none', presets: { mine: {} } })
    expect(await startSmoothScroll()).toBe(useSmoothScroll().lenis.value)
    expect(useSmoothScroll().lenis.value).not.toBeNull()
  })

  it('names a wrong overlay preset at install', () => {
    expect(() => install(app(), { preset: false, motion: { overlays: { dialog: 'zoom' } } })).toThrow(/no preset "zoom"/)
  })

  it('leaves overlays to CSS when off or unstyled, unless unstyled asks for it', () => {
    const off = app()
    expect(install(off, { preset: false, motion: false }).motion).toBe(false)
    registerAll(off, { motion: false })
    expect(off.directive('reveal')).toBeUndefined()
    expect(install(app(), { preset: false, unstyled: true }).motion).toBe(false)
    expect(install(app(), { preset: false, unstyled: true, motion: { overlays: {} } }).motion).toEqual({})
    expect(install(app(), { preset: false, motion: { overlays: false } }).motion).toBe(false)
  })
})
