import type { Preset } from '@momo-framework/themes'
import { computed, inject, provide } from 'vue'
import type { ComputedRef, InjectionKey } from 'vue'

export interface ThemeScopeContext {
  id: string
  preset: ComputedRef<Preset>
  scheme: ComputedRef<'light' | 'dark' | undefined>
  dir: ComputedRef<'ltr' | 'rtl' | undefined>
}

const THEME_SCOPE: InjectionKey<ThemeScopeContext | null> = Symbol('momo-theme-scope')

export const provideThemeScope = (scope: ThemeScopeContext) => provide(THEME_SCOPE, scope)

export const useThemeScope = () => inject(THEME_SCOPE, null)

export function useScopeAttrs() {
  const scope = useThemeScope()
  return computed(() => (scope
    ? { 'data-momo-theme': scope.id, 'data-theme': scope.scheme.value, 'data-preset': scope.preset.value.name, 'dir': scope.dir.value }
    : {}))
}
