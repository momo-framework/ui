import { setupMotion } from '@momo-framework/motion'
import type { MotionSetup } from '@momo-framework/motion'
import type { App } from 'vue'
import { checkOverlayMotion } from './overlays.ts'
import type { OverlayMotion } from './overlays.ts'

export interface MotionOptions extends MotionSetup {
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
  setupMotion(app, engine)
  return overlayMotion({ overlays, presets: engine.presets }, unstyled)
}
