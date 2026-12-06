import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import { ContextMenu, Panel } from '../../src/index.ts'
import { docs } from '../kit.ts'

const items = [
  { label: 'Open the card' },
  { label: 'Copy the phone', shortcut: 'Ctrl C' },
  { label: 'Archive', tone: 'negative' as const, separated: true },
]

const meta = {
  title: 'Components/Actions/ContextMenu',
  component: ContextMenu,
  args: { items, label: 'Patient actions' },
  parameters: docs('A menu at the pointer on a right click, or under the focused element on the context menu key and Shift F10. Every item also needs a visible way in, a right click is a shortcut.'),
  render: args => ({
    components: { ContextMenu, Panel },
    setup: () => ({ args }),
    template: '<ContextMenu v-bind="args"><Panel padded><button type="button">Ani Petrosyan, +374 91 204 118</button><p style="margin:0">Right click the card.</p></Panel></ContextMenu>',
  }),
} satisfies Meta<typeof ContextMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const target = within(canvasElement).getByRole('button', { name: /Ani Petrosyan/ })
    target.focus()
    await fireEvent.contextMenu(target, { clientX: 40, clientY: 40 })
    const menu = await within(document.body).findByRole('menu')
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: /Open the card/ })).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(target).toHaveFocus())
  },
}

export const Disabled: Story = {
  args: { disabled: true },
  parameters: { docs: { description: { story: '`disabled` lets the browser menu open, for example while a row is being saved.' } } },
}
