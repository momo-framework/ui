import { createTheme, definePreset } from '@momo-framework/themes'
import type { Preset, PresetOverrides, ThemeOptions } from '@momo-framework/themes'
import { computed } from 'vue'
import { applyPreset, current } from '../config.ts'

const state = computed(() => ({ name: current.preset.name, options: current.preset.options }))

export function useTheme() {
  const write = (preset: Preset) => applyPreset(preset, current.css)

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
