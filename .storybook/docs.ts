import { Controls, Description, DocsContainer, Primary, Stories, Subtitle, Title, useOf } from '@storybook/addon-docs/blocks'
import type { DocsContainerProps } from '@storybook/addon-docs/blocks'
import { createContext, createElement as h, Fragment, useContext, useEffect, useState } from 'react'
import type { PropsWithChildren, ReactNode } from 'react'
import { GLOBALS_UPDATED } from 'storybook/internal/core-events'
import { addons } from 'storybook/preview-api'
import { momoTheme, storedScheme } from './brand.ts'
import type { Scheme } from './brand.ts'
import { createTranslator, isLanguage, storedLanguage, translate } from './language.ts'
import type { Language } from './language.ts'

type Globals = Record<string, unknown> | undefined

const LanguageContext = createContext<Language>('en')

const UNTRANSLATED = 'pre, code, .sb-momo, .docblock-source, [data-no-translate]'

function schemeOf(globals: Globals): Scheme | undefined {
  const value = globals?.scheme
  return value === 'dark' || value === 'light' ? value : undefined
}

function languageOf(globals: Globals): Language | undefined {
  const value = globals?.locale
  return isLanguage(value) ? value : undefined
}

function untranslated(node: Node): boolean {
  const element = node instanceof Element ? node : node.parentElement
  return Boolean(element?.closest(UNTRANSLATED))
}

const docsText = typeof document === 'undefined' ? undefined : createTranslator(document.body, untranslated)

export function MomoDocsContainer(props: PropsWithChildren<DocsContainerProps>) {
  const context = props.context as unknown as { store?: { userGlobals?: { globals?: Record<string, unknown> } } }
  const initial = context.store?.userGlobals?.globals
  const [scheme, setScheme] = useState<Scheme>(schemeOf(initial) ?? storedScheme())
  const [language, setLanguage] = useState<Language>(languageOf(initial) ?? storedLanguage())

  useEffect(() => {
    const channel = addons.getChannel()
    const update = ({ globals }: { globals: Record<string, unknown> }) => {
      setScheme(schemeOf(globals) ?? 'light')
      setLanguage(languageOf(globals) ?? 'en')
    }
    channel.on(GLOBALS_UPDATED, update)
    return () => channel.off(GLOBALS_UPDATED, update)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = scheme
  }, [scheme])

  useEffect(() => {
    docsText?.use(language)
  }, [language])

  return h(LanguageContext.Provider, { value: language }, h(DocsContainer, { ...props, theme: momoTheme(scheme) }))
}

export function Lang({ is, children }: { is: Language, children?: ReactNode }) {
  const language = useContext(LanguageContext)
  const shown = language === 'hy' && is === 'en' ? 'en' : language
  return shown === is ? h(Fragment, null, children) : null
}

function partsOf(summary: string | undefined): string[] {
  const union = summary?.match(/Record<((?:\s*\|?\s*"[\w-]+")+)/)?.[1]
  return union ? [...union.matchAll(/"([\w-]+)"/g)].map(match => match[1] ?? '').filter(Boolean) : []
}

const PARTS_TEXT = 'Each part carries data-part and its state as data attributes. Style it from the app with [data-part=…] or pass attributes and classes to it through pt.'

function Parts() {
  const language = useContext(LanguageContext)
  const meta = useOf('meta', ['meta']) as unknown as { preparedMeta: { argTypes: Record<string, { table?: { type?: { summary?: string } } }>, title: string } }
  const parts = partsOf(meta.preparedMeta.argTypes.pt?.table?.type?.summary)
  if (parts.length === 0) {
    return null
  }
  return h(Fragment, null, h('h2', { id: 'parts' }, translate('Parts', language)), h('p', null, translate(PARTS_TEXT, language)), h('div', { 'className': 'sb-parts', 'data-no-translate': '' }, parts.map(part => h('code', { key: part }, part))))
}

export function MomoDocsPage() {
  const language = useContext(LanguageContext)
  return h(Fragment, null, h(Title), h(Subtitle), h(Description), h(Primary), h(Controls, { sort: 'none' }), h(Stories, { includePrimary: false, title: translate('Examples', language) }), h(Parts))
}
