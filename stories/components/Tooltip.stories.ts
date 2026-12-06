import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { Tooltip } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Overlays/Tooltip',
  component: Tooltip,
  args: { text: 'Patients waiting longer than 15 minutes', placement: 'top', delay: 400, disabled: false },
  argTypes: { placement: { control: 'select', options: ['bottom-start', 'bottom-end', 'bottom', 'top-start', 'top-end', 'top', 'right-start', 'left-start'] } },
  parameters: docs('A hint that adds to its trigger and is never its only name: an icon button still has aria-label. It shows after a pause on hover, at once on focus, stays while the pointer is on it, and hides on Escape. Content a person acts on goes into a Popover.'),
  render: args => ({
    components: kit,
    setup: () => ({ args }),
    template: '<div style="padding: 3rem 0"><Tooltip v-bind="args"><Button variant="outline" tone="neutral">Waiting: 4</Button></Tooltip></div>',
  }),
} satisfies Meta<typeof Tooltip>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const IconButtons: Story = {
  render: () => ({
    components: kit,
    template: `
      <div class="sb-row" style="padding: 3rem 0">
        <Tooltip text="Call"><Button square variant="ghost" tone="neutral" aria-label="Call"><Icon name="lucide:phone" /></Button></Tooltip>
        <Tooltip text="Edit"><Button square variant="ghost" tone="neutral" aria-label="Edit"><Icon name="lucide:pencil" /></Button></Tooltip>
        <Tooltip text="Download the card as PDF"><Button square variant="ghost" tone="neutral" aria-label="Download"><Icon name="lucide:download" /></Button></Tooltip>
      </div>`,
  }),
}

export const Hoverable: Story = {
  parameters: note('The pointer can move from the trigger onto the hint and read it: the hint waits a moment before it hides and stays while the pointer is on it (WCAG 1.4.13).'),
  args: { text: 'Patients waiting longer than 15 minutes are listed first on the desk', delay: 0 },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: /Waiting/ })
    await userEvent.hover(trigger)
    const tip = await within(document.body).findByRole('tooltip')
    await waitFor(() => expect(tip).toBeVisible())
    await userEvent.unhover(trigger)
    await userEvent.hover(tip)
    await new Promise(resolve => setTimeout(resolve, 300))
    await expect(tip).toBeVisible()
    await userEvent.unhover(tip)
    await waitFor(() => expect(tip).not.toBeVisible())
  },
}
