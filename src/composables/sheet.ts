import { watch } from 'vue'
import type { Ref } from 'vue'
import { onDispose } from './dispose.ts'

const PHONE = '(max-width: 40rem), (max-height: 30rem)'

export function onPhone(): boolean {
  return matchMedia(PHONE).matches
}

export function onTouch(): boolean {
  return matchMedia('(pointer: coarse)').matches
}

export function useSheet(popup: Ref<HTMLElement | undefined>, enabled: () => boolean) {
  let stop = () => {}

  const fit = (el: HTMLElement, view: VisualViewport) => {
    const zoomed = view.scale > 1
    const covered = zoomed ? 0 : Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop))
    el.style.setProperty('--_sheet-top', `${zoomed ? 0 : Math.round(view.offsetTop)}px`)
    el.style.setProperty('--_sheet-lift', `${covered}px`)
    el.style.setProperty('--_sheet-room', zoomed ? '100dvh' : `${Math.round(view.height)}px`)
  }

  watch(popup, (el) => {
    stop()
    if (!el || !window.visualViewport || !enabled()) {
      return
    }
    const view = window.visualViewport
    const update = () => fit(el, view)
    view.addEventListener('resize', update)
    view.addEventListener('scroll', update)
    stop = () => {
      view.removeEventListener('resize', update)
      view.removeEventListener('scroll', update)
    }
    update()
  }, { flush: 'post' })

  onDispose(() => stop())

  const keepTap = () => {
    const el = popup.value
    if (el && getComputedStyle(el).getPropertyValue('--_sheet')) {
      swallowClick(el.ownerDocument)
    }
  }

  return { keepTap }
}

function swallowClick(doc: Document): void {
  const swallow = (event: Event) => {
    event.preventDefault()
    event.stopPropagation()
  }
  const release = () => setTimeout(() => {
    doc.removeEventListener('click', swallow, true)
    doc.removeEventListener('pointerup', release, true)
    doc.removeEventListener('pointercancel', release, true)
  })
  doc.addEventListener('click', swallow, true)
  doc.addEventListener('pointerup', release, true)
  doc.addEventListener('pointercancel', release, true)
}
