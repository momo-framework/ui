import { computed, ref, shallowReactive } from 'vue'
import type { Ref } from 'vue'
import en from './locales/en.json'
import hy from './locales/hy.json'
import ru from './locales/ru.json'

export type MessageKey = keyof typeof en.momo
export type MessageParams = Record<string, string | number>
export interface Messages { momo: Record<MessageKey, string> }

export const messages: Record<'en' | 'ru' | 'hy', Messages> = { en, ru, hy }

export interface Translator {
  locale: Ref<string>
  locales: Ref<string[]>
  t: (key: MessageKey, params?: MessageParams) => string
  setLocale: (code: string) => void | Promise<void>
}

export interface VueI18nComposer {
  locale: Ref<string> | string
  availableLocales: readonly string[]
  t: (key: string, params?: MessageParams) => string
  te?: (key: string, locale?: string) => boolean
  mergeLocaleMessage?: (locale: string, messages: Messages) => void
  setLocale?: (code: string) => Promise<void>
}

export type VueI18nLike = VueI18nComposer | { global: VueI18nComposer }

const RTL = new Set(['ar', 'arc', 'ckb', 'dv', 'fa', 'he', 'ps', 'sd', 'ug', 'ur', 'yi'])

export function directionOf(code: string): 'ltr' | 'rtl' {
  return RTL.has(code.toLowerCase().replace(/-.*/, '')) ? 'rtl' : 'ltr'
}

export function nameOf(code: string): string {
  try {
    const name = String(new Intl.DisplayNames([code], { type: 'language' }).of(code))
    return name.charAt(0).toLocaleUpperCase(code) + name.slice(1)
  }
  catch {
    return code
  }
}

const format = (message: string, params: MessageParams = {}) => message.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match))

const known = shallowReactive<Record<string, Messages>>({ ...messages })

export function registerMessages(code: string, catalog: Messages): void {
  known[code] = catalog
}

export function catalogOf(code: string): Messages | undefined {
  return known[code] ?? known[code.toLowerCase().replace(/-.*/, '')]
}

export function wordsIn(code: string, key: MessageKey, params?: MessageParams): string | undefined {
  const message = catalogOf(code)?.momo[key]
  return message === undefined ? undefined : format(message, params)
}

export function createTranslator(code = 'en'): Translator {
  const locale = ref(code)
  return {
    locale,
    locales: computed(() => Object.keys(known)),
    t: (key, params) => format(known[locale.value]?.momo[key] ?? en.momo[key], params),
    setLocale: (next) => {
      if (!known[next]) {
        throw new Error(`Momo UI: no messages for "${next}". Add them with registerMessages('${next}', { momo: { ... } }) or install vue-i18n.`)
      }
      locale.value = next
    },
  }
}

export function fromVueI18n(i18n: VueI18nLike): Translator {
  const composer = 'global' in i18n ? i18n.global : i18n
  for (const code of composer.availableLocales) {
    const own = messages[code as keyof typeof messages]
    if (own && !composer.te?.('momo.close', code)) {
      composer.mergeLocaleMessage?.(code, own)
    }
  }
  const locale = computed({
    get: () => (typeof composer.locale === 'string' ? composer.locale : composer.locale.value),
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
