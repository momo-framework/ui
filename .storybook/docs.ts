import { Controls, Description, DocsContainer, Primary, Stories, Subtitle, Title, useOf } from '@storybook/addon-docs/blocks'
import type { DocsContainerProps } from '@storybook/addon-docs/blocks'
import { createElement as h, Fragment, useEffect, useState } from 'react'
import type { PropsWithChildren } from 'react'
import { GLOBALS_UPDATED } from 'storybook/internal/core-events'
import { addons } from 'storybook/preview-api'
import { momoTheme, storedScheme } from './brand.ts'
import type { Scheme } from './brand.ts'

function schemeOf(globals: Record<string, unknown> | undefined): Scheme | undefined {
  const value = globals?.scheme
  return value === 'dark' || value === 'light' ? value : undefined
}

export function MomoDocsContainer(props: PropsWithChildren<DocsContainerProps>) {
  const context = props.context as unknown as { store?: { userGlobals?: { globals?: Record<string, unknown> } } }
  const [scheme, setScheme] = useState<Scheme>(schemeOf(context.store?.userGlobals?.globals) ?? storedScheme())

  useEffect(() => {
    const channel = addons.getChannel()
    const update = ({ globals }: { globals: Record<string, unknown> }) => setScheme(schemeOf(globals) ?? 'light')
    channel.on(GLOBALS_UPDATED, update)
    return () => channel.off(GLOBALS_UPDATED, update)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = scheme
  }, [scheme])

  return h(DocsContainer, { ...props, theme: momoTheme(scheme) })
}

function partsOf(summary: string | undefined): string[] {
  const union = summary?.match(/Record<((?:\s*\|?\s*"[\w-]+")+)/)?.[1]
  return union ? [...union.matchAll(/"([\w-]+)"/g)].map(match => match[1] ?? '').filter(Boolean) : []
}

function Parts() {
  const meta = useOf('meta', ['meta']) as unknown as { preparedMeta: { argTypes: Record<string, { table?: { type?: { summary?: string } } }>, title: string } }
  const parts = partsOf(meta.preparedMeta.argTypes.pt?.table?.type?.summary)
  if (parts.length === 0) {
    return null
  }
  return h(Fragment, null,
    h('h2', { id: 'parts' }, 'Parts'),
    h('p', null, 'Each part carries data-part and its state as data attributes. Style it from the app with [data-part=…] or pass attributes and classes to it through pt.'),
    h('div', { className: 'sb-parts' }, parts.map(part => h('code', { key: part }, part))),
  )
}

export function MomoDocsPage() {
  return h(Fragment, null,
    h(Title),
    h(Subtitle),
    h(Description),
    h(Primary),
    h(Controls, { sort: 'none' }),
    h(Stories, { includePrimary: false, title: 'Examples' }),
    h(Parts),
  )
}
