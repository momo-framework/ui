import { createElement as h, useEffect } from 'react'
import { Button } from 'storybook/internal/components'
import { addons, types, useGlobals } from 'storybook/manager-api'
import { momoTheme, storedScheme, storeScheme } from './brand.ts'
import type { Scheme } from './brand.ts'
import { createTranslator, isLanguage, storedLanguage, storeLanguage, translate } from './language.ts'

addons.setConfig({
  theme: momoTheme(storedScheme()),
  sidebar: { showRoots: true },
  toolbar: { zoom: { hidden: true }, eject: { hidden: false } },
})

const SUN = 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z'
const MOON = 'M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z'

const chrome = createTranslator(document.body)
chrome.use(storedLanguage())

addons.register('momo/scheme', (api) => {
  addons.add('momo/scheme/tool', {
    type: types.TOOL,
    title: 'Theme of Storybook',
    match: ({ tabId }) => !tabId,
    render: () => {
      const [globals, updateGlobals] = useGlobals()
      const known: Scheme | undefined = globals.scheme === 'dark' || globals.scheme === 'light' ? globals.scheme : undefined
      const scheme: Scheme = known ?? storedScheme()
      const language = isLanguage(globals.locale) ? globals.locale : storedLanguage()

      useEffect(() => {
        if (known) {
          api.setOptions({ theme: momoTheme(known) })
          storeScheme(known)
        }
      }, [known])

      useEffect(() => {
        storeLanguage(language)
        document.documentElement.lang = language
        chrome.use(language)
      }, [language])

      const next: Scheme = scheme === 'dark' ? 'light' : 'dark'
      return h(
        Button,
        {
          key: 'momo-scheme',
          variant: 'ghost',
          padding: 'small',
          ariaLabel: translate(`Switch Storybook to ${next}`, language),
          onClick: () => updateGlobals({ scheme: next }),
        },
        h('svg', { 'width': 14, 'height': 14, 'viewBox': '0 0 24 24', 'fill': 'none', 'stroke': 'currentColor', 'strokeWidth': 2, 'strokeLinecap': 'round', 'strokeLinejoin': 'round', 'aria-hidden': true }, h('path', { d: scheme === 'dark' ? SUN : MOON })),
      )
    },
  })
})
