import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Stack } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const spaces = ['none', 'xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl']

const meta = {
  title: 'Layout/Stack',
  component: Stack,
  args: { direction: 'column', gap: 'md', align: 'stretch', justify: 'start', wrap: false, inline: false },
  argTypes: {
    direction: { control: 'inline-radio', options: ['column', 'row', 'column-reverse', 'row-reverse'] },
    gap: { control: 'select', options: spaces, description: 'A step of the space scale. Any other value is impossible, so two screens never drift apart by a pixel.' },
    align: { control: 'select', options: ['start', 'center', 'end', 'stretch', 'baseline'] },
    justify: { control: 'select', options: ['start', 'center', 'end', 'between', 'around', 'evenly'] },
  },
  parameters: docs(`
One axis of items with a gap from the space scale. Use it instead of margins: margins collapse, leak out of components and differ from screen to screen, a gap does not.

- **column**: form fields, sections of a page, cards in a list.
- **row** with \`wrap\`: tags, actions, filters that move to the next line on a phone.
- \`Spacer\` inside a row pushes the rest to the far end.
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<Stack v-bind="args"><div class="sb-card">First</div><div class="sb-card">Second</div><div class="sb-card">Third</div></Stack>' }),
} satisfies Meta<typeof Stack>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Toolbar: Story = {
  render: () => ({
    components: kit,
    template: `
      <Stack direction="row" align="center" gap="sm" wrap>
        <Input aria-label="Search products" placeholder="Search products" style="max-width: 16rem" />
        <Tag>In stock</Tag>
        <Tag>Under 50 €</Tag>
        <Spacer />
        <Button variant="outline" tone="neutral">Export</Button>
        <Button>Add product</Button>
      </Stack>`,
  }),
}

export const EveryGap: Story = {
  render: () => ({
    components: kit,
    setup: () => ({ spaces }),
    template: `
      <Stack gap="lg">
        <Stack v-for="gap in spaces" :key="gap" direction="row" align="center" gap="md">
          <code class="sb-code" style="width: 3rem">{{ gap }}</code>
          <Stack direction="row" :gap="gap"><Badge>1</Badge><Badge>2</Badge><Badge>3</Badge></Stack>
        </Stack>
      </Stack>`,
  }),
}
