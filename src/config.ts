import { DEFAULT_PREFIX, material, toCss } from '@momo-framework/themes'
import type { CssOptions, Preset, ThemeOptions } from '@momo-framework/themes'
import { inject, markRaw, reactive, shallowReactive } from 'vue'
import type { InjectionKey, Raw } from 'vue'
import type { ColorModeSource } from './composables/theme.ts'
import type { ComponentDefaults } from './composables/defaults.ts'
import { createTranslator } from './i18n.ts'
import type { Translator, VueI18nLike } from './i18n.ts'
import { overlayMotion } from './motion/install.ts'
import type { MotionOptions } from './motion/install.ts'
import type { OverlayMotion } from './motion/overlays.ts'
import { createIconStore } from './icons/registry.ts'
import type { IconStore } from './icons/registry.ts'
import type { IconCollection, IconSource } from './icons/types.ts'
import type { SystemIcon } from './icons/system.ts'
import type { GlobalPassThrough } from './pt.ts'

export interface IconOptions {
  bridge?: string | null
  fallbackToApi?: boolean
  apiEndpoint?: string
  collections?: Record<string, IconCollection>
  system?: Partial<Record<SystemIcon, IconSource>>
}

export interface IconConfig {
  bridge: string | null
  fallbackToApi: boolean
  apiEndpoint: string
  store: Raw<IconStore>
  system: Partial<Record<SystemIcon, IconSource>>
}

const API = 'https://api.iconify.design'

function iconConfig(options: IconOptions = {}): IconConfig {
  return {
    bridge: options.bridge ?? null,
    fallbackToApi: options.fallbackToApi ?? false,
    apiEndpoint: (options.apiEndpoint ?? API).replace(/\/+$/, ''),
    store: createIconStore(options.collections),
    system: markRaw({ ...options.system }),
  }
}

export type KitCssOptions = Omit<CssOptions, 'prefix'>

export interface MomoUIOptions {
  preset?: Preset | false
  current?: Preset
  theme?: ThemeOptions
  css?: KitCssOptions
  dir?: 'ltr' | 'rtl'
  unstyled?: boolean
  pt?: GlobalPassThrough
  ptOptions?: {
    mergeSections?: boolean
    mergeProps?: boolean
  }
  locale?: string
  i18n?: VueI18nLike | false
  colorMode?: ColorModeSource
  prefix?: string
  components?: boolean
  motion?: MotionOptions | false
  defaults?: ComponentDefaults
  reset?: boolean
  icons?: IconOptions
}

export interface MomoUIConfig {
  unstyled: boolean
  dir: 'ltr' | 'rtl' | null
  pt: GlobalPassThrough
  ptOptions: { mergeSections: boolean, mergeProps: boolean }
  i18n: Translator
  motion: OverlayMotion | false
  defaults: ComponentDefaults
  icons: IconConfig
}

export const CONFIG: InjectionKey<MomoUIConfig> = Symbol('momo-ui')

const STYLE_ID = 'momo-tokens'

const fallback: MomoUIConfig = reactive({
  unstyled: false,
  dir: null,
  pt: {},
  ptOptions: { mergeSections: true, mergeProps: true },
  i18n: markRaw(createTranslator()),
  motion: {},
  defaults: {},
  icons: iconConfig(),
})

export function createConfig(options: MomoUIOptions = {}): MomoUIConfig {
  const unstyled = options.unstyled ?? false
  return reactive({
    unstyled,
    dir: options.dir ?? null,
    pt: options.pt ?? {},
    ptOptions: { mergeSections: true, mergeProps: true, ...options.ptOptions },
    i18n: markRaw(createTranslator(options.locale)),
    motion: overlayMotion(options.motion, unstyled),
    defaults: options.defaults ?? {},
    icons: iconConfig(options.icons),
  })
}

export function useConfig(): MomoUIConfig {
  return inject(CONFIG, fallback)
}

export function choosePreset(preset: Preset, options: KitCssOptions = {}): void {
  const { prefix = DEFAULT_PREFIX } = options as CssOptions
  if (prefix !== DEFAULT_PREFIX) {
    throw new RangeError(`css.prefix is "${prefix}", and the styles of Momo UI read --${DEFAULT_PREFIX}-*: leave it out here and pass it to toCss() for a stylesheet of your own`)
  }
  current.preset = preset
  current.css = options
}

export function applyPreset(preset: Preset, options: KitCssOptions = {}): void {
  choosePreset(preset, options)
  if (typeof document === 'undefined') {
    return
  }

  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.append(style)
  }
  style.textContent = toCss(preset, options)
  document.documentElement.dataset.preset = preset.name
}

export const current: { preset: Preset, css: KitCssOptions } = shallowReactive({ preset: material, css: {} })

export function useT(): Translator['t'] {
  const config = useConfig()
  return (key, params) => config.i18n.t(key, params)
}
