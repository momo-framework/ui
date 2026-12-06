import { onDispose } from './dispose.ts'
import { watch } from 'vue'
import type { Ref } from 'vue'

let locks = 0
let saved = { overflow: '', paddingRight: '' }

export function useScrollLock(active: Ref<boolean>) {
  let held = false

  const lock = () => {
    held = true
    if (locks++ === 0) {
      const body = document.body
      const gap = window.innerWidth - document.documentElement.clientWidth
      saved = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
      if (gap > 0) {
        const padding = Number.parseFloat(getComputedStyle(body).paddingRight) || 0
        body.style.paddingRight = `${padding + gap}px`
      }
      body.style.overflow = 'hidden'
    }
  }

  const release = () => {
    if (!held) {
      return
    }
    held = false
    if (--locks === 0) {
      document.body.style.overflow = saved.overflow
      document.body.style.paddingRight = saved.paddingRight
    }
  }

  watch(active, (value) => {
    if (typeof document !== 'undefined') {
      if (value) {
        lock()
      }
      else {
        release()
      }
    }
  }, { immediate: true })

  onDispose(release)
}
