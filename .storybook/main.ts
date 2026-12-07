import { fileURLToPath } from 'node:url'
import remarkGfm from 'remark-gfm'
import type { StorybookConfig } from '@storybook/vue3-vite'

process.env.STORYBOOK = 'true'

const kit = fileURLToPath(new URL('../src/index.ts', import.meta.url))

const packages = [['charts', 'Charts'], ['maps', 'Maps'], ['media', 'Media'], ['phone', 'Phone'], ['qrcode', 'QR code'], ['motion', 'Motion']] as const

const weights = [400, 500, 700]

const fonts = weights.map(weight => `@font-face{font-family:Roboto;font-style:normal;font-weight:${weight};font-display:swap;src:url(./fonts/roboto-latin-${weight}-normal.woff2) format('woff2')}`).join('')

const config: StorybookConfig = {
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.ts'],
  addons: [
    { name: '@storybook/addon-docs', options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } } },
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
  ],
  framework: { name: '@storybook/vue3-vite', options: { docgen: 'vue-component-meta' } },
  refs: () => Object.fromEntries(packages.map(([id, title]) => [id, { title, url: `https://momo-framework.github.io/ui-${id}/`, expanded: false }])),
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  features: { sidebarOnboardingChecklist: false, menuOnboardingChecklist: false },
  docs: { defaultName: 'Docs' },
  staticDirs: ['./public'],
  managerHead: head => `${head}<link rel="icon" type="image/png" href="./favicon.png"><style>${fonts}</style>`,
  viteFinal: (vite) => {
    const alias = vite.resolve?.alias ?? []
    const known = Array.isArray(alias) ? alias : Object.entries(alias).map(([find, replacement]) => ({ find, replacement }))
    vite.resolve = { ...vite.resolve, alias: [{ find: /^@momo-framework\/ui$/, replacement: kit }, ...known] }
    return vite
  },
  storySorts: [{ order: ['Introduction', 'Packages', 'Foundations', ['Colors', 'Typography', 'Spacing and size', 'Elevation and motion', 'Icons'], 'Components', ['Actions', 'Forms', 'Data', 'Feedback', 'Overlays', 'Layout', 'Display'], 'Theming'] }],
}

export default config
