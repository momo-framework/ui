import { fileURLToPath } from 'node:url'
import { momoStorybook } from '@momo-framework/themes/storybook/main'
import remarkGfm from 'remark-gfm'

process.env.STORYBOOK = 'true'

const kit = fileURLToPath(new URL('../src/index.ts', import.meta.url))

const packages = [['charts', 'Charts'], ['maps', 'Maps'], ['markdown', 'Markdown'], ['media', 'Media'], ['phone', 'Phone'], ['qrcode', 'QR code'], ['motion', 'Motion']] as const

export default momoStorybook({
  root: fileURLToPath(new URL('..', import.meta.url)),
  addons: [
    { name: '@storybook/addon-docs', options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } } },
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
  ],
  refs: () => Object.fromEntries(packages.map(([id, title]) => [id, { title, url: `https://momo-framework.github.io/ui-${id}/`, expanded: false }])),
  viteFinal: (vite) => {
    const alias = vite.resolve?.alias ?? []
    const known = Array.isArray(alias) ? alias : Object.entries(alias).map(([find, replacement]) => ({ find, replacement }))
    vite.resolve = { ...vite.resolve, alias: [{ find: /^@momo-framework\/ui$/, replacement: kit }, ...known] }
    return vite
  },
  storySorts: [{ order: ['Introduction', 'Packages', 'Foundations', ['Colors', 'Typography', 'Spacing and size', 'Elevation and motion', 'Icons'], 'Components', ['Actions', 'Forms', 'Data', 'Feedback', 'Overlays', 'Layout', 'Display'], 'Theming'] }],
})
