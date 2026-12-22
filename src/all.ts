import { Motion, MotionGroup, vMagnetic, vParallax, vReveal } from '@momo-framework/motion'
import type { App, Component, Directive, Plugin } from 'vue'
import * as own from './components.ts'
import * as conversation from './conversation.ts'
import type { MomoUIOptions } from './config.ts'
import { install } from './install.ts'

type Components = typeof own & typeof conversation & { Motion: typeof Motion, MotionGroup: typeof MotionGroup }

export const components: Components = { ...own, ...conversation, Motion, MotionGroup }

export type ComponentName = keyof typeof components

const directives = { reveal: vReveal, parallax: vParallax, magnetic: vMagnetic }

export interface MomoUIAllOptions extends MomoUIOptions {
  prefix?: string
}

export function registerAll(app: App, { prefix = 'M', motion }: MomoUIAllOptions = {}): void {
  for (const [name, component] of Object.entries(components)) {
    app.component(`${prefix}${name}`, component as Component)
  }
  if (motion !== false) {
    for (const [name, directive] of Object.entries(directives)) {
      app.directive(name, directive as Directive)
    }
  }
}

export const MomoUI: Plugin<[MomoUIAllOptions?]> = {
  install: (app: App, options: MomoUIAllOptions = {}) => {
    install(app, options)
    registerAll(app, options)
  },
}

export default MomoUI
