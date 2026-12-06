import { installMotion as installEngine } from '@momo-framework/motion'
import type { MomoMotionOptions } from '@momo-framework/motion'
import type { App } from 'vue'
import { checkOverlayMotion } from './overlays.ts'
import type { OverlayMotion } from './overlays.ts'

export interface MotionOptions extends Omit<MomoMotionOptions, 'components' | 'directives'> {
  overlays?: OverlayMotion | false
}

export function installMotion(app: App, options: MotionOptions | false | undefined, unstyled: boolean): OverlayMotion | false {
  if (options === false) {
    return false
  }
  const { overlays = unstyled ? false : {}, ...engine } = options ?? {}
  installEngine(app, { ...engine, components: false })
  return overlays === false ? false : checkOverlayMotion(overlays)
}
