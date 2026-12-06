import { useMotion } from '@momo-framework/motion'
import { afterAll, afterEach, describe, expect, it } from 'vitest'
import { createApp } from 'vue'
import { install, motionPreset, motionSettings, startSmoothScroll, stopSmoothScroll, useSmoothScroll } from '../../src/index.ts'

const app = () => createApp({ render: () => null })

afterAll(async () => {
  (await useMotion().scroll()).ScrollTrigger.disable(false, true)
})

afterEach(() => {
  stopSmoothScroll()
  motionSettings.speed = 1
  motionSettings.reducedMotion = 'fade'
})

describe('motion of the kit', () => {
  it('is on by default: overlays on GSAP, directives without global components, no smooth scroll', () => {
    const host = app()
    expect(install(host, { preset: false }).motion).toEqual({})
    expect(host.directive('reveal')).toBeDefined()
    expect(host.directive('parallax')).toBeDefined()
    expect(host.directive('magnetic')).toBeDefined()
    expect(host.component('Motion')).toBeUndefined()
    expect(useSmoothScroll().lenis.value).toBeNull()
  })

  it('takes speed, reduced motion, own presets, overlay presets and smooth scroll', async () => {
    const config = install(app(), { preset: false, motion: { speed: 2, reducedMotion: 'none', presets: { mine: { from: { opacity: 0 } } }, overlays: { menu: 'mine', dialog: false }, smooth: true } })
    expect(config.motion).toEqual({ menu: 'mine', dialog: false })
    expect(motionSettings.speed).toBe(2)
    expect(motionSettings.reducedMotion).toBe('none')
    expect(motionPreset('mine')).toBeDefined()
    expect(await startSmoothScroll()).toBe(useSmoothScroll().lenis.value)
    expect(useSmoothScroll().lenis.value).not.toBeNull()
  })

  it('names a wrong overlay preset at install', () => {
    expect(() => install(app(), { preset: false, motion: { overlays: { dialog: 'zoom' } } })).toThrow(/no preset "zoom"/)
  })

  it('leaves overlays to CSS when off or unstyled, unless unstyled asks for it', () => {
    const off = app()
    expect(install(off, { preset: false, motion: false }).motion).toBe(false)
    expect(off.directive('reveal')).toBeUndefined()
    expect(install(app(), { preset: false, unstyled: true }).motion).toBe(false)
    expect(install(app(), { preset: false, unstyled: true, motion: { overlays: {} } }).motion).toEqual({})
    expect(install(app(), { preset: false, motion: { overlays: false } }).motion).toBe(false)
  })
})
