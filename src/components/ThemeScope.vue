<script setup lang="ts">
import { createTheme, toCss } from '@momo-framework/themes'
import type { Preset, ThemeOptions } from '@momo-framework/themes'
import { computed, useId } from 'vue'
import { provideThemeScope, useThemeScope } from '../state/theme-scope.ts'
import { themeOf } from '../state/use-theme.ts'

const props = withDefaults(defineProps<{
  preset?: Preset
  primary?: ThemeOptions['primary']
  surface?: ThemeOptions['surface']
  density?: ThemeOptions['density']
  ripple?: boolean
  inputVariant?: ThemeOptions['inputVariant']
  scheme?: 'light' | 'dark'
  dir?: 'ltr' | 'rtl'
  as?: string
}>(), { as: 'div', ripple: undefined })

defineSlots<{ default?: () => unknown }>()

const current = themeOf()
const id = useId()
const scope = `[data-momo-theme="${id}"]`

const parent = useThemeScope()
const theme = computed(() => {
  const { primary, surface, density, ripple, inputVariant } = props
  const options = Object.fromEntries(Object.entries({ primary, surface, density, ripple, inputVariant }).filter(([, v]) => v !== undefined)) as ThemeOptions
  return createTheme(props.preset ?? parent?.preset.value ?? current.preset, options)
})
const scheme = computed(() => props.scheme ?? parent?.scheme.value)
const direction = computed(() => props.dir ?? parent?.dir.value)
const css = computed(() => {
  const around = parent ? [current.preset, parent.preset.value] : current.preset
  return toCss(theme.value, { ...current.css, scope, base: scheme.value ? undefined : around }).replaceAll('<', '\\3C ')
})

provideThemeScope({ id, preset: theme, scheme, dir: direction })
</script>

<template>
  <component :is="as" :data-momo-theme="id" :data-theme="scheme" :data-preset="theme.name" :dir="dir">
    <component :is="'style'" v-bind="{ innerHTML: css }" />
    <slot />
  </component>
</template>
