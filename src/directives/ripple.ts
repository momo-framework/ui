import { motionEnter, motionLeave } from '@momo-framework/motion'
import type { MotionPreset } from '@momo-framework/motion'
import type { Directive } from 'vue'

const SPREAD: MotionPreset = { from: { scale: 0 }, to: { scale: 1 }, pace: 'slow', ease: 'enter' }
const FADE: MotionPreset = { from: {}, leave: { opacity: 0 }, pace: 'slow' }

export const vRipple: Directive<HTMLElement, boolean | undefined> = {
  mounted(el, binding) {
    const press = (event: PointerEvent) => {
      if ((el as RippleHost)[OFF] || event.button !== 0 || el.matches(':disabled, [aria-disabled="true"], [data-disabled]')) {
        return
      }
      if (getComputedStyle(el).getPropertyValue('--m-ripple').trim() !== 'on') {
        return
      }
      wave(surfaceOf(el), event)
    }
    el.addEventListener('pointerdown', press)
    ;(el as RippleHost)[KEY] = press
    ;(el as RippleHost)[OFF] = binding.value === false
  },
  updated(el, binding) {
    ;(el as RippleHost)[OFF] = binding.value === false
  },
  beforeUnmount(el) {
    el.removeEventListener('pointerdown', (el as RippleHost)[KEY] as EventListener)
  },
}

const KEY = Symbol('ripple')
const OFF = Symbol('ripple-off')

type RippleHost = HTMLElement & { [KEY]?: (event: PointerEvent) => void, [OFF]?: boolean }

function surfaceOf(el: HTMLElement): HTMLElement {
  if (getComputedStyle(el).getPropertyValue('--m-ripple-surface').trim() !== 'part') {
    return el
  }
  return el.querySelector<HTMLElement>('[data-ripple-surface]') ?? el
}

function wave(el: HTMLElement, event: PointerEvent): void {
  if (getComputedStyle(el).position === 'static') {
    el.style.position = 'relative'
  }

  let layer = el.querySelector<HTMLElement>(':scope > .m-ripple')
  if (!layer) {
    layer = document.createElement('span')
    layer.className = 'm-ripple'
    layer.setAttribute('aria-hidden', 'true')
    el.prepend(layer)
  }

  const rect = el.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y))
  const span = document.createElement('span')
  span.style.cssText = `width:${radius * 2}px;height:${radius * 2}px;left:${x - radius}px;top:${y - radius}px`
  layer.append(span)
  const spreading = motionEnter(span, SPREAD)

  const release = () => {
    window.removeEventListener('pointerup', release)
    window.removeEventListener('pointercancel', release)
    void spreading.then(() => motionLeave(span, FADE)).then(() => span.remove())
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
}
