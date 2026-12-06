import { computed } from 'vue'
import { useConfig } from '../config.ts'
import { directionOf, nameOf } from '../i18n.ts'

export interface LocaleOption {
  code: string
  name: string
  dir: 'ltr' | 'rtl'
}

export function useLocale() {
  const config = useConfig()
  const code = computed(() => config.i18n.locale.value)
  const locales = computed<LocaleOption[]>(() => config.i18n.locales.value.map(item => ({ code: item, name: nameOf(item), dir: directionOf(item) })))

  const set = async (next: string) => {
    await config.i18n.setLocale(next)
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next
      document.documentElement.dir = config.dir ?? directionOf(next)
    }
  }

  return { code, locales, set }
}

export function useLang(props: { locale?: string | undefined }) {
  const { code } = useLocale()
  return computed(() => props.locale ?? code.value)
}
