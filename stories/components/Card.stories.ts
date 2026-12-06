import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Card } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Display/Card',
  component: Card,
  args: { title: 'Linen shirt', description: 'Relaxed fit, three colours', variant: 'outlined', padding: 'lg', orientation: 'vertical', interactive: false, level: 3 },
  argTypes: {
    variant: { control: 'inline-radio', options: ['outlined', 'elevated', 'filled'] },
    padding: { control: 'select', options: ['none', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl'] },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
  },
  parameters: docs(`
One object in a list or a grid: a product, an article, a plan, a person. Parts: \`media\`, a title with a description, \`actions\` in the corner, the body and a \`footer\` that sticks to the bottom so cards of different height line up in a \`Grid\`.

For a whole card that opens something pass \`as="a"\` with \`href\` and \`interactive\`. \`Panel\` is for a section of a work screen, \`Card\` for one of many things.
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<div style="max-width: 20rem"><Card v-bind="args"><p style="margin: 0">From 39 €</p><template #footer><Button size="sm">Add to cart</Button></template></Card></div>' }),
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Variants: Story = {
  render: () => ({
    components: kit,
    template: `
      <Grid min="14rem" gap="lg">
        <Card v-for="variant in ['outlined', 'elevated', 'filled']" :key="variant" :variant="variant" :title="variant" description="Same content, other weight" :level="2" />
      </Grid>`,
  }),
}

export const WithMedia: Story = {
  render: () => ({
    components: kit,
    template: `
      <Grid min="16rem" gap="lg">
        <Card title="Weekend in Dilijan" description="Forest, lake and old town" :level="2">
          <template #media><AspectRatio :ratio="16 / 9" style="background: var(--m-primary-subtle)" /></template>
          <template #actions><Button variant="ghost" tone="neutral" size="sm" square aria-label="Save"><Icon name="lucide:plus" /></Button></template>
          <template #footer><Button size="sm">Book</Button><Button size="sm" variant="ghost">Details</Button></template>
        </Card>
        <Card title="Pro plan" description="For teams up to 20" orientation="horizontal" variant="filled" :level="2">
          <template #media><div style="height: 100%; min-height: 6rem; background: var(--m-info-subtle)" /></template>
          <template #footer><Button size="sm" variant="outline">Choose</Button></template>
        </Card>
        <Card as="a" href="#article" interactive title="How to pick a size" description="Five minutes to read" :level="2" />
      </Grid>`,
  }),
}
