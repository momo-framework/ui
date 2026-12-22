import { setupMotion } from '@momo-framework/motion'
import { gsapEngine, loadGsap } from '@momo-framework/motion/gsap'
import { describe, expect, it } from 'vitest'
import { createApp } from 'vue'
import { overlayEnter, overlayLeave } from '../../src/index.ts'
import type { OverlayContext } from '../../src/index.ts'

setupMotion(createApp({}), { engine: gsapEngine() })
const gsap = await loadGsap()

const overlay = (dialog = false) => {
  const root = document.createElement('div')
  root.innerHTML = dialog ? '<div data-part="backdrop"></div><div data-part="panel"></div>' : ''
  document.body.append(root)
  return root
}

const originAt = async (placement: string | undefined, kind: OverlayContext['kind'] = 'menu') => {
  const element = overlay()
  const playing = overlayEnter(element, { kind, placement })
  const origin = String(gsap.getProperty(element, 'transformOrigin')).replace(/ 0px$/, '')
  const y = gsap.getProperty(element, 'y')
  await playing
  return { origin, y }
}

describe('overlay motion', () => {
  it('fades the backdrop and plays the panel of a dialog and of a sheet', async () => {
    for (const context of [{ kind: 'dialog' }, { kind: 'sheet', position: 'start' }, { kind: 'sheet', position: 'right' }, { kind: 'sheet' }, { kind: 'sheet', position: 'top' }] as OverlayContext[]) {
      const root = overlay(true)
      const playing = overlayEnter(root, context)
      expect(gsap.getProperty(root.querySelector('[data-part="backdrop"]'), 'opacity')).toBe(0)
      await playing
      await overlayLeave(root, context)
      expect(root.style.opacity).toBe('')
    }
    await overlayEnter(overlay(), { kind: 'dialog' })
  })

  it('grows a popup from the side it opens to', async () => {
    expect(await originAt('bottom-start')).toEqual({ origin: '0% 0%', y: -6 })
    expect(await originAt('top-end')).toEqual({ origin: '100% 100%', y: 6 })
    expect((await originAt('bottom')).origin).toBe('50% 0%')
    expect((await originAt('right-start')).origin).toBe('0% 0%')
    expect((await originAt('left-end')).origin).toBe('100% 100%')
  })

  it('fades a tooltip in place so its text never scales or shifts', async () => {
    const tip = overlay()
    const playing = overlayEnter(tip, { kind: 'tooltip', placement: 'top' })
    expect(gsap.getProperty(tip, 'opacity')).toBe(0)
    expect(gsap.getProperty(tip, 'scale')).toBe(1)
    expect(gsap.getProperty(tip, 'y')).toBe(0)
    await playing
  })

  it('brings toasts from their edge and folds them away', async () => {
    const top = overlay()
    const entering = overlayEnter(top, { kind: 'toast', placement: 'top-end' })
    expect(gsap.getProperty(top, 'y')).toBe(-24)
    await entering
    await overlayLeave(top, { kind: 'toast', placement: 'top-end' })
    expect(top.style.height).toBe('0px')
    const bottom = overlay()
    const rising = overlayEnter(bottom, { kind: 'toast' })
    expect(gsap.getProperty(bottom, 'y')).toBe(24)
    await rising
  })

  it('opens the aside of the shell from no width and folds it back', async () => {
    const aside = overlay()
    Object.defineProperty(aside, 'offsetWidth', { value: 352 })
    const opening = overlayEnter(aside, { kind: 'aside' })
    expect(gsap.getProperty(aside, 'width')).toBe(0)
    expect(gsap.getProperty(aside, 'opacity')).toBe(0)
    await opening
    expect(aside.style.width).toBe('')
    await overlayLeave(aside, { kind: 'aside' })
    expect(aside.style.width).toBe('0px')
  })

  it('takes own presets per kind or turns a kind off', async () => {
    const motion = { menu: false, toast: 'fade', tooltip: 'pop' } as const
    const menu = overlay()
    await overlayEnter(menu, { kind: 'menu' }, motion)
    expect(menu.getAttribute('style')).toBeNull()
    const toast = overlay()
    await overlayEnter(toast, { kind: 'toast' }, motion)
    await overlayLeave(toast, { kind: 'toast' }, motion)
    expect(toast.style.height).toBe('')
    await overlayEnter(overlay(), { kind: 'tooltip' }, motion)
  })
})
