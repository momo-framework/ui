import { createTheme, material, toCss } from '@momo-framework/themes'
import type { CssOptions, Preset, ThemeOptions } from '@momo-framework/themes'
import { inject, markRaw, reactive, shallowReactive, watch } from 'vue'
import type { App, InjectionKey } from 'vue'
import { useColorModeSource } from './composables/theme.ts'
import type { ColorModeSource } from './composables/theme.ts'
import type { ComponentDefaults } from './composables/defaults.ts'
import { createTranslator, directionOf, fromVueI18n } from './i18n.ts'
import type { Translator, VueI18nLike } from './i18n.ts'
import { installMotion, overlayMotion } from './motion/install.ts'
import type { MotionOptions } from './motion/install.ts'
import type { OverlayMotion } from './motion/overlays.ts'
import { registerIconCollection } from './icons/registry.ts'
import type { IconCollection } from './icons/types.ts'
import type { GlobalPassThrough } from './pt.ts'

export interface IconOptions {
  bridge?: string | null
  fallbackToApi?: boolean
  apiEndpoint?: string
  collections?: Record<string, IconCollection>
}

export interface IconConfig {
  bridge: string | null
  fallbackToApi: boolean
  apiEndpoint: string
}

const ICON_DEFAULTS: IconConfig = { bridge: null, fallbackToApi: false, apiEndpoint: 'https://api.iconify.design' }

function iconConfig(options: IconOptions = {}): IconConfig {
  return {
    bridge: options.bridge ?? ICON_DEFAULTS.bridge,
    fallbackToApi: options.fallbackToApi ?? ICON_DEFAULTS.fallbackToApi,
    apiEndpoint: (options.apiEndpoint ?? ICON_DEFAULTS.apiEndpoint).replace(/\/+$/, ''),
  }
}

export interface MomoUIOptions {
  preset?: Preset | false
  current?: Preset
  theme?: ThemeOptions
  css?: CssOptions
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

function translatorFor(app: App, options: MomoUIOptions): Translator {
  const external = options.i18n === false ? undefined : options.i18n ?? (app.config.globalProperties as { $i18n?: VueI18nLike }).$i18n
  return markRaw(external ? fromVueI18n(external) : createTranslator(options.locale))
}

export function useConfig(): MomoUIConfig {
  return inject(CONFIG, fallback)
}

export function applyPreset(preset: Preset, options: CssOptions = {}): void {
  current.preset = preset
  current.css = options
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

export const current: { preset: Preset, css: CssOptions } = shallowReactive({ preset: material, css: {} })

export function install(app: App, options: MomoUIOptions = {}, components: Record<string, object> = {}): MomoUIConfig {
  const config = createConfig({ ...options, motion: false })
  for (const [prefix, icons] of Object.entries(options.icons?.collections ?? {})) {
    registerIconCollection(prefix, icons)
  }
  config.i18n = translatorFor(app, options)
  config.motion = installMotion(app, options.motion, config.unstyled)
  useColorModeSource(options.colorMode ?? null)
  app.provide(CONFIG, config)
  app.config.globalProperties.$momo = config

  const preset = options.preset ?? material
  if (preset === false && options.current) {
    current.preset = options.current
    current.css = options.css ?? {}
  }
  if (preset !== false) {
    applyPreset(options.theme ? createTheme(preset, options.theme) : preset, options.css)
  }
  if (typeof document !== 'undefined') {
    if (options.reset === false) {
      document.documentElement.dataset.mReset = 'off'
    }
    if (options.dir) {
      document.documentElement.dir = options.dir
    }
    else {
      watch(config.i18n.locale, (code) => {
        document.documentElement.lang = code
        document.documentElement.dir = directionOf(code)
      }, { immediate: true })
    }
  }

  if (options.components !== false) {
    const prefix = options.prefix ?? 'M'
    for (const [name, component] of Object.entries(components)) {
      app.component(`${prefix}${name}`, component)
    }
  }

  return config
}

export function useT(): Translator['t'] {
  const config = useConfig()
  return (key, params) => config.i18n.t(key, params)
}
