import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { provide, ref } from 'vue'
import { CONFIG, createConfig, ICON, Icon, LUCIDE, Pagination } from '../../src/index.ts'
import { note } from '../kit.ts'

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
    setup() {
      const names = new Map(Object.entries(LUCIDE).map(([name, glyph]) => [glyph, `lucide:${name}`]))
      const copied = ref('')
      const usage = (key: string) => `<MIcon :name="ICON.${key}" />`
      const copy = async (key: string) => {
        await navigator.clipboard?.writeText(`import { ICON } from '@momo-framework/ui'\n\n${usage(key)}`).catch(() => undefined)
        copied.value = key
      }
      return { glyphs: Object.entries(ICON).map(([key, glyph]) => ({ key, glyph, name: names.get(glyph) })), copied, copy }
    },
    template: `
      <p class="sb-caption">{{ glyphs.length }} glyphs come with the kit. Press one to copy its import.</p>
      <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: .5rem">
        <button v-for="{ key, glyph, name } in glyphs" :key="key" type="button" class="sb-card" style="display:grid; justify-items:center; gap:.5rem; padding: 1rem .5rem; color: inherit; font: inherit; cursor: pointer" @click="copy(key)">
          <span style="font-size: 1.5rem; display: inline-flex"><Icon :name="glyph" /></span>
          <span class="sb-code">{{ copied === key ? 'Copied' : 'ICON.' + key }}</span>
          <span class="sb-caption">{{ name }}</span>
        </button>
      </div>`,
  }),
}

export const Directions: StoryObj = {
  parameters: note('The kit mirrors its own previous and next arrows in RTL by CSS of the component that draws them. `Icon` alone draws the glyph as it is.'),
  render: () => ({
    components: { Icon, Pagination },
    setup: () => ({ ICON, page: ref(2) }),
    template: `
      <div style="display:grid; gap: 1rem">
        <div v-for="dir in ['ltr', 'rtl']" :key="dir" :dir="dir" style="display:grid; gap:.5rem">
          <span class="sb-caption">{{ dir }}</span>
          <span style="font-size: 1.5rem"><Icon :name="ICON.chevronLeft" /> <Icon :name="ICON.chevronRight" /></span>
          <Pagination v-model:page="page" :total="60" :aria-label="'Pages ' + dir" />
        </div>
      </div>`,
  }),
}

export const NotFound: StoryObj = {
  parameters: note('Without a network, or with an unknown name, `Icon` keeps an empty box of the same size, so the row does not jump. A failed request is asked again after 10 seconds, an unknown name after 5 minutes.'),
  render: () => ({
    components: { Icon },
    setup: () => provide(CONFIG, createConfig({ icons: { fallbackToApi: true, apiEndpoint: 'data:,' } })),
    template: `
      <div class="sb-row" style="gap: 1rem; font-size: 1.5rem">
        <span style="display:inline-flex; outline: 1px dashed var(--m-border-default)"><Icon name="offline:none" label="Not loaded" /></span>
        <span style="font-size: 1rem">Text next to it stays in place</span>
      </div>`,
  }),
}

export const ByName: StoryObj = {
  parameters: note('These glyphs do not come with the kit: Storybook registers the ones that its stories name, an app registers its own set.'),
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
