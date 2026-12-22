import { createTheme, DEFAULT_PREFIX, definePreset, material, toCss } from '@momo-framework/themes'
import type { CssOptions, Preset, PresetOverrides, ThemeOptions } from '@momo-framework/themes'
import { computed, shallowReactive } from 'vue'
import type { KitCssOptions, MomoUIConfig } from '../config.ts'
import { perApp, useConfig } from './kit.ts'
import { paintPage } from './page.ts'

export const themeOf = perApp((): { preset: Preset, css: KitCssOptions } => shallowReactive({ preset: material, css: {} }))

export function choosePreset(preset: Preset, options: KitCssOptions = {}, config: MomoUIConfig = useConfig()): void {
  const { prefix = DEFAULT_PREFIX } = options as CssOptions
  if (prefix !== DEFAULT_PREFIX) {
    throw new RangeError(`css.prefix is "${prefix}", and the styles of Momo UI read --${DEFAULT_PREFIX}-*: leave it out here and pass it to toCss() for a stylesheet of your own`)
  }
  Object.assign(themeOf(config), { preset, css: options })
}

export function applyPreset(preset: Preset, options: KitCssOptions = {}, config: MomoUIConfig = useConfig()): void {
  choosePreset(preset, options, config)
  if (typeof document !== 'undefined') {
    paintPage(config, { css: toCss(preset, options), preset: preset.name })
  }
}

export function useTheme() {
  const config = useConfig()
  const current = themeOf(config)
  const state = computed(() => ({ name: current.preset.name, options: current.preset.options }))
  const write = (preset: Preset) => applyPreset(preset, current.css, config)

  return {
    state,
    use: (preset: Preset, keep = true) => {
      const { primary, surface, density, ripple, inputVariant } = current.preset.options
      write(keep ? createTheme(preset, { primary, surface: surface as ThemeOptions['surface'], density, ripple, inputVariant }) : preset)
    },
    set: (options: ThemeOptions) => write(createTheme(current.preset, options)),
    update: (overrides: PresetOverrides) => write(definePreset(current.preset, overrides)),
    get: (): Preset => current.preset,
  }
}
