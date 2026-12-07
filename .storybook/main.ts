import { fileURLToPath } from 'node:url'
import remarkGfm from 'remark-gfm'
import type { StorybookConfig } from '@storybook/vue3-vite'

process.env.STORYBOOK = 'true'

const kit = fileURLToPath(new URL('../src/index.ts', import.meta.url))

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
  refs: {
    charts: { title: 'Charts', url: 'https://momo-framework.github.io/ui-charts/', expanded: false },
    maps: { title: 'Maps', url: 'https://momo-framework.github.io/ui-maps/', expanded: false },
    media: { title: 'Media', url: 'https://momo-framework.github.io/ui-media/', expanded: false },
    phone: { title: 'Phone', url: 'https://momo-framework.github.io/ui-phone/', expanded: false },
    qrcode: { title: 'QR code', url: 'https://momo-framework.github.io/ui-qrcode/', expanded: false },
    motion: { title: 'Motion', url: 'https://momo-framework.github.io/ui-motion/', expanded: false },
  },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  docs: { defaultName: 'Docs' },
  staticDirs: ['./public'],
  managerHead: head => `${head}<link rel="icon" type="image/svg+xml" href="./favicon.svg"><style>${fonts}</style>`,
  viteFinal: (vite) => {
    const alias = vite.resolve?.alias ?? []
    const known = Array.isArray(alias) ? alias : Object.entries(alias).map(([find, replacement]) => ({ find, replacement }))
    vite.resolve = { ...vite.resolve, alias: [{ find: /^@momo-framework\/ui$/, replacement: kit }, ...known] }
    return vite
  },
  storySorts: [{ order: ['Introduction', 'Packages', 'Foundations', ['Colors', 'Typography', 'Spacing and size', 'Elevation and motion', 'Icons'], 'Components', ['Actions', 'Forms', 'Data', 'Feedback', 'Overlays', 'Layout', 'Display'], 'Patterns', 'Theming'] }],
}

export default config
