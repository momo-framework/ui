import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Stat } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Display/Stat',
  component: Stat,
  args: { label: 'Revenue', value: 48250, delta: 12.4, hint: 'Since last month', invert: false, format: { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 } },
  parameters: docs(`
One number with its change. Numbers follow the language of the page (\`format\` takes options of \`Intl.NumberFormat\`). The change is green when it is good: for refunds, waiting time or errors pass \`invert\`, and a fall turns green.
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<Stat v-bind="args" />' }),
} satisfies Meta<typeof Stat>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Row: Story = {
  render: () => ({
    components: kit,
    template: `
      <Grid min="11rem" gap="lg">
        <Stat label="Visitors" :value="18420" :delta="6" />
        <Stat label="Conversion" value="3.4%" :delta="-0.3" delta-label="-0.3 pp" />
        <Stat label="Refunds" :value="23" :delta="-12" invert />
        <Stat label="Uptime" value="99.98%" :delta="0" hint="30 days" />
      </Grid>`,
  }),
}

export const Loading: Story = {
  render: () => ({
    components: kit,
    template: `
      <Grid min="8rem" gap="md" fit>
        <Card><Stat label="Visitors" :value="0" loading /></Card>
        <Card><Stat label="Average waiting time in the queue" value="4 min" loading /></Card>
        <Card><Stat label="Refunds" :value="23" /></Card>
        <Card><Stat label="Average waiting time in the queue" value="4 min" /></Card>
      </Grid>`,
  }),
}
