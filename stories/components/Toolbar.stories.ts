import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Button, Divider, Toolbar, ToggleButton } from '../../src/index.ts'
import { docs } from '../kit.ts'

const meta = {
  title: 'Components/Actions/Toolbar',
  component: Toolbar,
  args: { label: 'Text format' },
  parameters: docs('A set of controls that takes one Tab stop. Arrows move inside, Home and End jump to the ends, fields keep their own arrows.'),
  render: args => ({
    components: { Button, Divider, Toolbar, ToggleButton },
    setup: () => ({ args }),
    template: `
      <Toolbar v-bind="args">
        <ToggleButton>Bold</ToggleButton>
        <ToggleButton>Italic</ToggleButton>
        <ToggleButton>Underline</ToggleButton>
        <Divider :orientation="args.orientation === 'vertical' ? 'horizontal' : 'vertical'" />
        <Button variant="ghost">Link</Button>
        <Button variant="ghost">Image</Button>
      </Toolbar>`,
  }),
} satisfies Meta<typeof Toolbar>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole('toolbar', { name: 'Text format' })
    await userEvent.tab()
    await expect(within(bar).getByRole('button', { name: 'Bold' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(within(bar).getByRole('button', { name: 'Italic' })).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(within(bar).getByRole('button', { name: 'Image' })).toHaveFocus()
  },
}

export const Vertical: Story = {
  args: { orientation: 'vertical', label: 'Tools' },
  parameters: { docs: { description: { story: 'A side panel of tools. Up and Down move, Left and Right stay with the page.' } } },
}
