<script setup lang="ts">
import { createTheme, toCss } from '@momo-framework/themes'
import type { Preset, ThemeOptions } from '@momo-framework/themes'
import { computed, useId } from 'vue'
import { current } from '../config.ts'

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

const id = useId()
const scope = `[data-momo-theme="${id}"]`

const css = computed(() => {
  const { primary, surface, density, ripple, inputVariant } = props
  const options = Object.fromEntries(Object.entries({ primary, surface, density, ripple, inputVariant }).filter(([, v]) => v !== undefined)) as ThemeOptions
  return toCss(createTheme(props.preset ?? current.preset, options), { ...current.css, scope })
})
</script>

<template>
  <component :is="as" :data-momo-theme="id" :data-theme="scheme" :data-preset="(preset ?? current.preset).name" :dir="dir">
    <component :is="'style'">{{ css }}</component>
    <slot />
  </component>
</template>
