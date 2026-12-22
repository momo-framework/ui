import { createTheme, material } from '@momo-framework/themes'
import { markRaw, watch } from 'vue'
import type { App } from 'vue'
import { applyPreset, CONFIG, createConfig, current } from './config.ts'
import type { MomoUIConfig, MomoUIOptions } from './config.ts'
import { useColorModeSource } from './composables/theme.ts'
import { createTranslator, directionOf, fromVueI18n } from './i18n.ts'
import type { Translator, VueI18nLike } from './i18n.ts'
import { installMotion } from './motion/install.ts'
import { LUCIDE } from './icons/lucide.ts'
import { registerIconCollection } from './icons/registry.ts'

function translatorFor(app: App, options: MomoUIOptions): Translator {
  const external = options.i18n === false ? undefined : options.i18n ?? (app.config.globalProperties as { $i18n?: VueI18nLike }).$i18n
  return markRaw(external ? fromVueI18n(external) : createTranslator(options.locale))
}

export function install(app: App, options: MomoUIOptions = {}, components: Record<string, object> = {}): MomoUIConfig {
  const config = createConfig({ ...options, motion: false })
  registerIconCollection('lucide', LUCIDE, config.icons.store)
  for (const [prefix, icons] of Object.entries(options.icons?.collections ?? {})) {
    registerIconCollection(prefix, icons, config.icons.store)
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
