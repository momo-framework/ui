import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { VisuallyHidden } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Layout/VisuallyHidden',
  component: VisuallyHidden,
  args: { focusable: false },
  parameters: docs(`
Text that screen readers say and eyes do not see: the meaning of an icon, the state of a step, the unit of a number. With \`focusable\` it appears when it gets the focus, the way a "Skip to content" link should.
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<p>Cart <Badge>3</Badge><VisuallyHidden v-bind="args"> items in the cart</VisuallyHidden></p>' }),
} satisfies Meta<typeof VisuallyHidden>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const SkipLink: Story = {
  render: () => ({
    components: kit,
    template: '<VisuallyHidden as="a" href="#main" focusable class="sb-card" style="display: inline-block">Skip to content</VisuallyHidden><p id="main">Press Tab to see the link.</p>',
  }),
}
