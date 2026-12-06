import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Grid } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Layout/Grid',
  component: Grid,
  args: { columns: 3, gap: 'md' },
  argTypes: { gap: { control: 'select', options: ['none', 'xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl'] } },
  parameters: docs(`
Columns of equal width with a gap from the scale.

- \`columns\`: a number gives equal columns, a string is a template (\`2fr 1fr\`).
- \`min\`: as many columns as fit, each at least this wide. A card grid that needs no breakpoints: four on a desktop, one on a phone.
- \`fit\` stretches the items when there are fewer than the row holds.
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<Grid v-bind="args"><div v-for="n in 6" :key="n" class="sb-card">Cell {{ n }}</div></Grid>' }),
} satisfies Meta<typeof Grid>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const CardsWithoutBreakpoints: Story = {
  render: () => ({
    components: kit,
    setup: () => ({ products: ['Linen shirt', 'Canvas tote', 'Wool scarf', 'Leather wallet', 'Desk lamp'] }),
    template: `
      <Grid min="14rem" gap="lg">
        <Card v-for="name in products" :key="name" :title="name" description="Ships in 2 days" :level="2">
          <template #footer><Button size="sm">Add to cart</Button></template>
        </Card>
      </Grid>`,
  }),
}

export const Dashboard: Story = {
  render: () => ({
    components: kit,
    template: `
      <Grid min="12rem" gap="md">
        <Card padding="md"><Stat label="Revenue" :value="48250" :delta="12.4" hint="Since last month" /></Card>
        <Card padding="md"><Stat label="Orders" :value="1294" :delta="3.1" /></Card>
        <Card padding="md"><Stat label="Refunds" :value="23" :delta="8" invert /></Card>
        <Card padding="md"><Stat label="Avg. response" value="2 h" :delta="0" /></Card>
      </Grid>`,
  }),
}
