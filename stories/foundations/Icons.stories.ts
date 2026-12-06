import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ICON, Icon } from '../../src/index.ts'

const meta: Meta = {
  title: 'Foundations/Icons',
  component: Icon,
  parameters: {
    docs: {
      description: {
        component: [
          'Icons are [Lucide](https://lucide.dev): a 24 px grid, a 2 px stroke, the size and colour of the text around them.',
          '`name` takes an Iconify name such as `lucide:phone`, icon data `{ body, viewBox }`, or a Vue component. A name is looked up in the registry first and drawn inline, so it is in the server HTML. Under Nuxt, `@momo-framework/nuxt` hands any other name to `@nuxt/icon`; without Nuxt it is fetched from the Iconify API in the browser.',
          '`ICON` holds only the glyphs the kit draws itself: `scripts/build-icons.mjs` collects them from the code. It is not a general icon set.',
          'Decorative by default; with `label` the icon gets `role="img"` and a name.',
        ].join('\n\n'),
      },
    },
  },
}
export default meta

export const Kit: StoryObj = {
  render: () => ({
    components: { Icon },
    setup: () => ({ glyphs: Object.entries(ICON) }),
    template: `
      <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: .5rem">
        <div v-for="[key, glyph] in glyphs" :key="key" class="sb-card" style="display:grid; justify-items:center; gap:.5rem; padding: 1rem .5rem">
          <span style="font-size: 1.5rem; display: inline-flex"><Icon :name="glyph" /></span>
          <span class="sb-code">ICON.{{ key }}</span>
        </div>
      </div>`,
  }),
}

export const ByName: StoryObj = {
  render: () => ({
    components: { Icon },
    setup: () => ({ names: ['lucide:phone-incoming', 'lucide:phone-missed', 'lucide:stethoscope', 'lucide:calendar-check', 'lucide:shield', 'lucide:users'] }),
    template: `
      <div class="sb-row" style="gap: 1.5rem; font-size: 1.5rem">
        <Icon v-for="name in names" :key="name" :name="name" />
      </div>`,
  }),
}

export const Sizes: StoryObj = {
  render: () => ({
    components: { Icon },
    template: `
      <div class="sb-row" style="gap: 1.5rem; align-items: baseline">
        <span style="font-size: .875rem"><Icon name="lucide:phone" /> 14 px</span>
        <span style="font-size: 1rem"><Icon name="lucide:phone" /> 16 px</span>
        <span style="font-size: 1.5rem"><Icon name="lucide:phone" /> 24 px</span>
        <span style="font-size: 2rem; color: var(--m-primary-text)"><Icon name="lucide:phone" label="Call" /></span>
        <span style="font-size: 1.5rem"><Icon name="lucide:loader-circle" spin label="Loading" /></span>
      </div>`,
  }),
}
