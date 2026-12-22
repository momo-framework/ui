import { installMotion as installEngine } from '@momo-framework/motion'
import type { MomoMotionOptions } from '@momo-framework/motion'
import type { App } from 'vue'
import { checkOverlayMotion } from './overlays.ts'
import type { OverlayMotion } from './overlays.ts'

export interface MotionOptions extends Omit<MomoMotionOptions, 'components' | 'directives'> {
  overlays?: OverlayMotion | false
}

export function overlayMotion(options: MotionOptions | false | undefined, unstyled: boolean): OverlayMotion | false {
  if (options === false) {
    return false
  }
  const overlays = options?.overlays ?? (unstyled ? false : {})
  return overlays === false ? false : checkOverlayMotion(overlays, options?.presets)
}

export function installMotion(app: App, options: MotionOptions | false | undefined, unstyled: boolean): OverlayMotion | false {
  if (options === false) {
    return false
  }
  const { overlays, ...engine } = options ?? {}
  installEngine(app, { ...engine, components: false })
  return overlayMotion({ overlays, presets: engine.presets }, unstyled)
}
