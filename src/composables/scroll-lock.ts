import { onDispose } from './dispose.ts'
import { watch } from 'vue'
import type { Ref } from 'vue'

let locks = 0
let saved = { overflow: '', side: 'padding-right', padding: '' }

function gutterKept(): boolean {
  return [document.documentElement, document.body].some(el => String(getComputedStyle(el).scrollbarGutter).includes('stable'))
}

export function useScrollLock(active: Ref<boolean>) {
  let held = false

  const lock = () => {
    held = true
    if (locks++ === 0) {
      const body = document.body
      const gap = window.innerWidth - document.documentElement.clientWidth
      const side = getComputedStyle(document.documentElement).direction === 'rtl' ? 'padding-left' : 'padding-right'
      saved = { overflow: body.style.overflow, side, padding: body.style.getPropertyValue(side) }
      if (gap > 0 && !gutterKept()) {
        const padding = Number.parseFloat(getComputedStyle(body).getPropertyValue(side)) || 0
        body.style.setProperty(side, `${padding + gap}px`)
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
      document.body.style.setProperty(saved.side, saved.padding)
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
