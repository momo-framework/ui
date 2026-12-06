import { useMotion } from '@anidzen/momo-motion'
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeAll } from 'vitest'

beforeAll(() => {
  useMotion().gsap.globalTimeline.timeScale(40)
})

afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
  document.documentElement.removeAttribute('style')
})

enableAutoUnmount(afterEach)
