import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ScrollArea } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Layout/ScrollArea',
  component: ScrollArea,
  args: { orientation: 'vertical', scrollbar: 'thin', maxHeight: '12rem', label: 'Recent orders' },
  argTypes: { orientation: { control: 'inline-radio', options: ['vertical', 'horizontal', 'both'] }, scrollbar: { control: 'inline-radio', options: ['thin', 'hidden', 'native'] } },
  parameters: docs(`
A box that scrolls on its own with the scroll bar of the theme. Once the content overflows it can take the keyboard focus, so arrows scroll it without a mouse; give it a \`label\` and it becomes a named region.

The same bar is on the page itself and on any element with the class \`m-scrollbar\`; \`m-scrollbar-none\` hides the bar and keeps scrolling.
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<div class="sb-narrow"><ScrollArea v-bind="args"><p v-for="n in 20" :key="n" style="margin: 0 0 var(--m-space-sm)">Order #{{ 1000 + n }}</p></ScrollArea></div>' }),
} satisfies Meta<typeof ScrollArea>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const HorizontalChips: Story = {
  render: () => ({
    components: kit,
    template: `
      <ScrollArea orientation="horizontal" scrollbar="hidden" label="Categories" style="max-width: 22rem">
        <Stack direction="row" gap="xs" style="width: max-content">
          <Tag v-for="name in ['Shirts', 'Trousers', 'Shoes', 'Bags', 'Hats', 'Scarves', 'Belts', 'Socks']" :key="name">{{ name }}</Tag>
        </Stack>
      </ScrollArea>`,
  }),
}
