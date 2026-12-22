import { createTheme, material } from '@momo-framework/themes'
import { effectScope, watch } from 'vue'
import type { App } from 'vue'
import { CONFIG, createConfig } from './config.ts'
import type { MomoUIConfig, MomoUIOptions } from './config.ts'
import { createTranslator, directionOf, fromVueI18n } from './i18n.ts'
import type { Translator, VueI18nLike } from './i18n.ts'
import { installMotion } from './motion/install.ts'
import { LUCIDE } from './icons/lucide.ts'
import { registerIconCollection } from './icons/registry.ts'
import { bindConfig, whenGone } from './state/kit.ts'
import { paintPage } from './state/page.ts'
import { bindColorMode } from './state/theme.ts'
import { applyPreset, choosePreset } from './state/use-theme.ts'

function translatorFor(app: App, options: MomoUIOptions): Translator {
  const external = options.i18n === false ? undefined : options.i18n ?? (app.config.globalProperties as { $i18n?: VueI18nLike }).$i18n
  return external ? fromVueI18n(external) : createTranslator(options.locale, options.messages)
}

export function install(app: App, options: MomoUIOptions = {}): MomoUIConfig {
  const scope = effectScope(true)
  const config = createConfig({ ...options, motion: false }, scope.run(() => translatorFor(app, options)))
  bindConfig(app, config)
  whenGone(config, () => scope.stop())
  registerIconCollection('lucide', LUCIDE, config.icons.store)
  for (const [prefix, icons] of Object.entries(options.icons?.collections ?? {})) {
    registerIconCollection(prefix, icons, config.icons.store)
  }
  config.motion = installMotion(app, options.motion, config.unstyled)
  bindColorMode(config, options.colorMode ?? null)
  app.provide(CONFIG, config)
  app.config.globalProperties.$momo = config

  const preset = options.preset ?? material
  if (preset === false && options.current) {
    choosePreset(options.current, options.css, config)
  }
  if (preset !== false) {
    applyPreset(options.theme ? createTheme(preset, options.theme) : preset, options.css, config)
  }
  if (typeof document !== 'undefined') {
    if (options.reset === false) {
      paintPage(config, { reset: 'off' })
    }
    scope.run(() => watch(config.i18n.locale, lang => paintPage(config, { lang, dir: config.dir ?? directionOf(lang) }), { immediate: true }))
  }

  return config
}
