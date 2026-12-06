import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Step, Swatch } from './tokens.ts'

const meta: Meta = {
  title: 'Foundations/Colors',
  tags: ['!autodocs'],
  parameters: { a11y: { test: 'off' } },
}
export default meta

const group = (title: string, names: string[], note: string) => ({ title, names, note })

export const Roles: StoryObj = {
  render: () => ({
    components: { Swatch },
    setup: () => ({
      groups: [
        group('Surfaces', ['--m-surface-canvas', '--m-surface-base', '--m-surface-raised', '--m-surface-sunken', '--m-surface-overlay', '--m-surface-hover', '--m-surface-active', '--m-surface-inverse'], 'The page is one step darker than panels, so a table stands out without a shadow. In dark, surfaces get lighter with elevation.'),
        group('Text', ['--m-text-default', '--m-text-muted', '--m-text-subtle', '--m-text-disabled', '--m-text-inverse'], 'From 4.5:1 to 7:1 against every surface in both schemes, checked by tests for every preset, primary and surface.'),
        group('Lines', ['--m-border-subtle', '--m-border-default', '--m-border-strong', '--m-focus-ring'], 'strong edges inputs at 3:1 against the surface, as WCAG asks of controls.'),
      ],
    }),
    template: `
      <div class="sb-stack">
        <section v-for="g in groups" :key="g.title" class="sb-stack-sm">
          <h2 style="margin:0; font-size: var(--m-font-size-lg)">{{ g.title }}</h2>
          <p style="margin:0; color: var(--m-text-muted); max-width: 60ch">{{ g.note }}</p>
          <div class="sb-grid" style="grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr))"><Swatch v-for="n in g.names" :key="n" :name="n" /></div>
        </section>
      </div>`,
  }),
}

export const Tones: StoryObj = {
  render: () => ({
    components: { Swatch },
    setup: () => ({
      tones: ['primary', 'neutral', 'positive', 'negative', 'warning', 'info'],
      roles: ['solid', 'solid-hover', 'contrast', 'subtle', 'subtle-hover', 'text', 'border'],
    }),
    template: `
      <div class="sb-stack">
        <section v-for="t in tones" :key="t" class="sb-stack-sm">
          <h2 style="margin:0; font-size: var(--m-font-size-lg); text-transform: capitalize">{{ t }}</h2>
          <div class="sb-ramp"><Swatch v-for="r in roles" :key="r" :name="'--m-' + t + '-' + r" :label="r" /></div>
        </section>
      </div>`,
  }),
}

export const Scales: StoryObj = {
  render: () => ({
    components: { Step },
    setup: () => ({
      primary: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950],
      neutral: [0, 25, 50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 850, 900, 925, 950, 975, 1000],
    }),
    template: `
      <div class="sb-stack">
        <section class="sb-stack-sm"><h2 style="margin:0; font-size: var(--m-font-size-lg)">Primary</h2><div class="sb-scale"><Step v-for="s in primary" :key="s" :name="'--m-primary-' + s" :label="String(s)" /></div></section>
        <section class="sb-stack-sm"><h2 style="margin:0; font-size: var(--m-font-size-lg)">Neutral</h2><div class="sb-scale"><Step v-for="s in neutral" :key="s" :name="'--m-neutral-' + s" :label="String(s)" /></div></section>
        <p class="sb-caption">Hover a step for its token and value.</p>
      </div>`,
  }),
}
