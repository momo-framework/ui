import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { carbon } from '@momo-framework/themes'
import { ThemeScope } from '../../src/index.ts'
import { kit } from '../kit.ts'

const meta: Meta = {
  title: 'Theming/ThemeScope',
  component: ThemeScope,
  parameters: { docs: { description: { component: 'A preset, colours, scheme and direction for a part of the page: a dark call window over a light desk, a preview of the brand colour of a client, an embedded widget. PrimeVue themes only the whole app and single components; here the components inside need nothing to know about it.' } } },
}
export default meta

export const DarkIsland: StoryObj = {
  render: () => ({
    components: kit,
    template: `
      <div class="sb-row" style="align-items: stretch; gap: 1.5rem">
        <div class="sb-card sb-stack-sm" style="width: 18rem"><strong>The page</strong><span style="color: var(--m-text-muted)">Follows the toolbar.</span><Button variant="soft">Action</Button></div>
        <ThemeScope scheme="dark" primary="emerald" style="width: 18rem; padding: 1.25rem; border-radius: var(--m-radius-surface); background: var(--m-surface-overlay); color: var(--m-text-default); font-family: var(--m-font-sans)">
          <div class="sb-stack-sm"><strong>Always dark, emerald</strong><span style="color: var(--m-text-muted)">Whatever the page shows.</span><div class="sb-row"><Button>Answer</Button><Button variant="soft" tone="negative">Decline</Button></div></div>
        </ThemeScope>
      </div>`,
  }),
}

export const BrandPreview: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ carbon, brands: ['oklch(0.55 0.2 290)', '#e4572e', 'teal', 'noir'] }),
    template: `
      <div class="sb-row" style="align-items: stretch">
        <ThemeScope v-for="b in brands" :key="b" :preset="carbon" :primary="b" density="compact" style="padding: 1rem; background: var(--m-surface-base); border: 1px solid var(--m-border-subtle); font-family: var(--m-font-sans); color: var(--m-text-default)">
          <div class="sb-stack-sm"><span class="sb-code">carbon, {{ b }}</span><div class="sb-row"><Button size="sm">Book</Button><Badge tone="primary">New</Badge></div><Progress :value="60" size="sm" label="Plan" /></div>
        </ThemeScope>
      </div>`,
  }),
}
