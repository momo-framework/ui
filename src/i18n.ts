import { computed, ref, shallowReactive, watch } from 'vue'
import type { Ref } from 'vue'
import { catalogOf, fill, messages } from './lib/messages.ts'
import type { Catalogs, MessageKey, MessageParams, OwnMessages } from './lib/messages.ts'

export { directionOf } from './lib/direction.ts'
export { messages } from './lib/messages.ts'
export type { Catalogs, MessageKey, MessageParams, Messages, OwnMessages } from './lib/messages.ts'

export interface Translator {
  locale: Ref<string>
  locales: Ref<string[]>
  t: (key: MessageKey, params?: MessageParams) => string
  setLocale: (code: string) => void | Promise<void>
  catalogs?: Catalogs
}

export interface VueI18nComposer {
  locale: Ref<string> | string
  availableLocales: readonly string[]
  t: (key: string, params?: MessageParams) => string
  te?: (key: string, locale?: string) => boolean
  mergeLocaleMessage?: (locale: string, messages: OwnMessages) => void
  setLocale?: (code: string) => Promise<void>
}

export type VueI18nLike = VueI18nComposer | { global: VueI18nComposer }

export function nameOf(code: string): string {
  try {
    const name = String(new Intl.DisplayNames([code], { type: 'language' }).of(code))
    return name.charAt(0).toLocaleUpperCase(code) + name.slice(1)
  }
  catch {
    return code
  }
}

function withOwn(own: Catalogs): Record<string, OwnMessages> {
  const known: Record<string, OwnMessages> = { ...messages }
  for (const [code, { momo }] of Object.entries(own)) {
    known[code] = { momo: { ...catalogOf(code, messages)?.momo, ...momo } }
  }
  return known
}

export function createTranslator(code = 'en', own: Catalogs = {}): Translator {
  const locale = ref(code)
  const known = shallowReactive(withOwn(own))
  return {
    locale,
    locales: computed(() => Object.keys(known)),
    catalogs: known,
    t: (key, params) => fill(catalogOf(locale.value, known)?.momo[key] ?? messages.en.momo[key], params),
    setLocale: (next) => {
      if (!catalogOf(next, known)) {
        throw new Error(`Momo UI: no messages for "${next}". Give them to the plugin as messages: { '${next}': { momo: { ... } } } or install vue-i18n.`)
      }
      locale.value = next
    },
  }
}

function complete(composer: VueI18nComposer, code: string): void {
  const words = catalogOf(code, messages)?.momo
  if (!words) {
    return
  }
  const missing = Object.entries(words).filter(([key]) => !composer.te?.(`momo.${key}`, code))
  if (missing.length > 0) {
    composer.mergeLocaleMessage?.(code, { momo: Object.fromEntries(missing) })
  }
}

export function fromVueI18n(i18n: VueI18nLike): Translator {
  const composer = 'global' in i18n ? i18n.global : i18n
  const current = () => (typeof composer.locale === 'string' ? composer.locale : composer.locale.value)
  watch(() => [...new Set([...composer.availableLocales, current()])], codes => codes.forEach(code => complete(composer, code)), { immediate: true, flush: 'sync' })
  const locale = computed({
    get: current,
    set: (code: string) => {
      if (typeof composer.locale === 'string') {
        composer.locale = code
      }
      else {
        composer.locale.value = code
      }
    },
  })
  return {
    locale,
    locales: computed(() => [...composer.availableLocales]),
    t: (key, params) => composer.t(`momo.${key}`, params ?? {}),
    setLocale: code => (composer.setLocale ? composer.setLocale(code) : void (locale.value = code)),
  }
}
