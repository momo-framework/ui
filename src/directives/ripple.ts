import { motionEnter, motionLeave, motionSettingsOf } from '@momo-framework/motion'
import type { MotionPreset, MotionSettings } from '@momo-framework/motion'
import type { ComponentPublicInstance, Directive } from 'vue'
import { CONFIG } from '../config.ts'
import type { MomoUIConfig } from '../config.ts'

const SPREAD: MotionPreset = { from: { scale: 0 }, to: { scale: 1 }, pace: 'slow', ease: 'enter' }
const FADE: MotionPreset = { from: {}, leave: { opacity: 0 }, pace: 'slow' }

function still(instance: unknown, settings: MotionSettings): boolean {
  const config = (instance as ComponentPublicInstance | null)?.$.appContext.provides[CONFIG as symbol] as MomoUIConfig | undefined
  return config?.motion === false || (settings.reducedMotion !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches)
}

export const vRipple: Directive<HTMLElement, boolean | undefined> = {
  mounted(el, binding) {
    const press = (event: PointerEvent) => {
      if ((el as RippleHost)[OFF] || event.button !== 0 || el.matches(':disabled, [aria-disabled="true"], [data-disabled]')) {
        return
      }
      if (getComputedStyle(el).getPropertyValue('--m-ripple').trim() !== 'on') {
        return
      }
      const settings = motionSettingsOf(binding.instance)
      if (still(binding.instance, settings)) {
        return
      }
      wave(el as RippleHost, event, settings)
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
    for (const drop of [...wavesOf(el)]) {
      drop()
    }
    waves.delete(el)
  },
}

const KEY = Symbol('ripple')
const OFF = Symbol('ripple-off')

type RippleHost = HTMLElement & { [KEY]?: (event: PointerEvent) => void, [OFF]?: boolean }

const waves = new WeakMap<HTMLElement, Set<() => void>>()

function wavesOf(el: HTMLElement): Set<() => void> {
  const known = waves.get(el) ?? new Set()
  waves.set(el, known)
  return known
}

function surfaceOf(el: HTMLElement): HTMLElement {
  if (getComputedStyle(el).getPropertyValue('--m-ripple-surface').trim() !== 'part') {
    return el
  }
  return el.querySelector<HTMLElement>('[data-ripple-surface]') ?? el
}

function layerOf(el: HTMLElement): HTMLElement {
  const known = el.querySelector<HTMLElement>(':scope > .m-ripple')
  if (known) {
    return known
  }
  const layer = document.createElement('span')
  layer.className = 'm-ripple'
  layer.setAttribute('aria-hidden', 'true')
  el.prepend(layer)
  return layer
}

function wave(host: RippleHost, event: PointerEvent, settings: MotionSettings): void {
  const el = surfaceOf(host)
  if (getComputedStyle(el).position === 'static') {
    el.style.position = 'relative'
  }

  const layer = layerOf(el)
  const rect = el.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y))
  const span = document.createElement('span')
  span.style.cssText = `width:${radius * 2}px;height:${radius * 2}px;left:${x - radius}px;top:${y - radius}px`
  layer.append(span)
  const spreading = motionEnter(span, SPREAD, { settings })

  const quiet = () => {
    window.removeEventListener('pointerup', release)
    window.removeEventListener('pointercancel', release)
  }
  const drop = () => {
    quiet()
    wavesOf(host).delete(drop)
    span.remove()
    if (!layer.hasChildNodes()) {
      layer.remove()
    }
  }
  const release = (up: PointerEvent) => {
    if (up.pointerId === event.pointerId) {
      quiet()
      void spreading.then(() => motionLeave(span, FADE, { settings })).then(drop)
    }
  }
  wavesOf(host).add(drop)
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
}
