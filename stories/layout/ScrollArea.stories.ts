import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ScrollArea } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Layout/ScrollArea',
  component: ScrollArea,
  args: { orientation: 'vertical', scrollbar: 'overlay', type: 'hover', maxHeight: '12rem', label: 'Recent orders' },
  argTypes: { orientation: { control: 'inline-radio', options: ['vertical', 'horizontal', 'both'] }, scrollbar: { control: 'inline-radio', options: ['overlay', 'thin', 'hidden', 'native'] }, type: { control: 'inline-radio', options: ['hover', 'scroll', 'always'] } },
  parameters: docs(`
A box that scrolls on its own. The bar lies over the content and takes no width from it, so nothing moves when the content outgrows the box; the scrolling itself stays native. Once the content overflows it can take the keyboard focus, so arrows scroll it without a mouse; give it a \`label\` and it becomes a named region.

Dialogs, menus, lists, trees and tables of the kit scroll with the same bar. The page itself and any element with the class \`m-scrollbar\` have the thin native one; \`m-scrollbar-none\` hides the bar and keeps scrolling.
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<div class="sb-narrow"><ScrollArea v-bind="args"><p v-for="n in 20" :key="n" style="margin: 0 0 var(--m-space-sm)">Order #{{ 1000 + n }}</p></ScrollArea></div>' }),
} satisfies Meta<typeof ScrollArea>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const BothWays: Story = {
  args: { orientation: 'both', type: 'always', label: 'Floor plan' },
  render: args => ({ components: kit, setup: () => ({ args }), template: '<div class="sb-narrow"><ScrollArea v-bind="args"><p v-for="n in 20" :key="n" style="margin: 0 0 var(--m-space-sm); inline-size: 60rem">Room {{ 100 + n }}, second floor, windows to the yard, next to the stairs and the lift</p></ScrollArea></div>' }),
}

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
