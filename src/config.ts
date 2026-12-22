import type { CssOptions, Preset, ThemeOptions } from '@momo-framework/themes'
import { markRaw, reactive } from 'vue'
import type { InjectionKey, Raw } from 'vue'
import type { ColorModeSource } from './state/theme.ts'
import type { ComponentDefaults } from './state/defaults.ts'
import { createTranslator } from './i18n.ts'
import type { Translator, VueI18nLike } from './i18n.ts'
import type { Catalogs } from './lib/messages.ts'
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
  messages?: Catalogs
  timeZone?: string
  colorMode?: ColorModeSource
  motion?: MotionOptions | false
  defaults?: ComponentDefaults
  reset?: boolean
  icons?: IconOptions
}

export interface MomoUIConfig {
  unstyled: boolean
  dir: 'ltr' | 'rtl' | null
  timeZone: string | null
  pt: GlobalPassThrough
  ptOptions: { mergeSections: boolean, mergeProps: boolean }
  i18n: Translator
  motion: OverlayMotion | false
  defaults: ComponentDefaults
  icons: IconConfig
}

export const CONFIG: InjectionKey<MomoUIConfig> = Symbol('momo-ui')

export function createConfig(options: MomoUIOptions = {}, i18n: Translator = createTranslator(options.locale, options.messages)): MomoUIConfig {
  const unstyled = options.unstyled ?? false
  return reactive({
    unstyled,
    dir: options.dir ?? null,
    timeZone: options.timeZone ?? null,
    pt: options.pt ?? {},
    ptOptions: { mergeSections: true, mergeProps: true, ...options.ptOptions },
    i18n: markRaw(i18n),
    motion: overlayMotion(options.motion, unstyled),
    defaults: options.defaults ?? {},
    icons: iconConfig(options.icons),
  })
}
