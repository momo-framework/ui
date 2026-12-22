import { setupMotion } from '@momo-framework/motion'
import { gsapEngine, loadGsap } from '@momo-framework/motion/gsap'
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeAll } from 'vitest'
import { createApp } from 'vue'

const css = CSS
Object.defineProperty(globalThis, 'CSS', { configurable: true, writable: true, value: { ...css, escape: css.escape, supports: (...args: [string] | [string, string]) => !args[0].startsWith('position-') && css.supports(...(args as [string])) } })

Object.defineProperty(Element.prototype, 'animate', { configurable: true, writable: true, value: undefined })

beforeAll(async () => {
  setupMotion(createApp({}), { engine: gsapEngine() })
  const gsap = await loadGsap()
  gsap.globalTimeline.timeScale(40)
  globalThis.fetch = () => Promise.reject(new TypeError('unit tests do not reach the network'))
})

afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
  document.documentElement.removeAttribute('style')
})

enableAutoUnmount(afterEach)
