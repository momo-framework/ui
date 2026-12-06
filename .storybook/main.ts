import remarkGfm from 'remark-gfm'
import type { StorybookConfig } from '@storybook/vue3-vite'

process.env.STORYBOOK = 'true'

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
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  docs: { defaultName: 'Docs' },
  staticDirs: ['./public'],
  managerHead: head => `${head}<link rel="icon" type="image/svg+xml" href="./favicon.svg"><style>${fonts}</style>`,
  storySorts: [{ order: ['Introduction', 'Foundations', ['Colors', 'Typography', 'Spacing and size', 'Elevation and motion', 'Icons'], 'Components', ['Actions', 'Forms', 'Data', 'Feedback', 'Overlays', 'Layout', 'Display'], 'Patterns', 'Theming'] }],
}

export default config
