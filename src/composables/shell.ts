import { inject, provide } from 'vue'
import type { InjectionKey, Ref } from 'vue'

export type ShellNavigation = 'start' | 'end' | 'top' | 'bottom'

export type ShellReveal = 'always' | 'hover' | 'scroll'

export type ShellRail = 'labels' | 'icons'

export type NavOrientation = 'vertical' | 'horizontal' | 'bar'

export interface ShellLayout {
  navigation: ShellNavigation
  reveal: ShellReveal
  collapsed: boolean
}

export interface ShellContext {
  collapsed: Ref<boolean>
  rail: Ref<ShellRail>
  compact: Ref<boolean>
  navigation: Ref<ShellNavigation>
  layout: Ref<ShellLayout>
  orientation: Ref<NavOrientation>
  close: () => void
  open: () => void
  hide: () => void
  set: (change: Partial<ShellLayout>) => void
}

const SHELL: InjectionKey<ShellContext> = Symbol('momo-shell')

export function provideShell(context: ShellContext): void {
  provide(SHELL, context)
}

export function useShell(): ShellContext | null {
  return inject(SHELL, null)
}
