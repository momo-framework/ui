import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { Actions, Button, Divider, Toolbar, ToggleButton } from '../../src/index.ts'
import { docs, note } from '../kit.ts'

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

export const FromAList: Story = {
  parameters: note('`Actions` draws buttons from the items of a menu. The ones without room move into "More actions", with the same words, icons and handlers. Controls of your own stay next to it.'),
  render: () => ({
    components: { Actions, Button, Toolbar },
    setup() {
      const width = ref('100%')
      const last = ref('nothing yet')
      const items = ['Call', 'Send SMS', 'Move the visit', 'Print the card', 'Archive'].map(label => ({ label, disabled: label === 'Print the card', onSelect: () => (last.value = label) }))
      return { width, last, items }
    },
    template: `
      <div class="sb-stack-sm">
        <div data-testid="frame" :style="{ width }">
          <Toolbar label="Patient"><Button size="sm" variant="soft" @click="width = width === '100%' ? '18rem' : '100%'">Change the width</Button><Actions :items="items" size="sm" /></Toolbar>
        </div>
        <p class="sb-code">last: {{ last }}</p>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Change the width' }))
    const more = await canvas.findByRole('button', { name: 'More actions' })
    const bar = canvas.getByRole('toolbar').getBoundingClientRect()
    await waitFor(() => expect(more.getBoundingClientRect().right).toBeLessThanOrEqual(bar.right + 1))
    await expect(more.getBoundingClientRect().top).toBeLessThan(bar.top + 8)
    await userEvent.click(more)
    await userEvent.click(await within(document.body).findByRole('menuitem', { name: 'Archive' }))
    await expect(canvas.getByText('last: Archive')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Change the width' }))
    await userEvent.click(await canvas.findByRole('button', { name: 'Send SMS' }))
    await expect(canvas.getByText('last: Send SMS')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Print the card' })).toBeDisabled()
  },
}
