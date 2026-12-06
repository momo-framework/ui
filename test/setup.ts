import { useMotion } from '@momo-framework/motion'
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeAll } from 'vitest'

beforeAll(() => {
  useMotion().gsap.globalTimeline.timeScale(40)
  globalThis.fetch = () => Promise.reject(new TypeError('unit tests do not reach the network'))
})

afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
  document.documentElement.removeAttribute('style')
})

enableAutoUnmount(afterEach)
