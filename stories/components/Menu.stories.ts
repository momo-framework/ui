import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { Button, Icon, Menu, useToast } from '../../src/index.ts'
import { docs, note } from '../kit.ts'

const meta = {
  title: 'Components/Actions/Menu',
  component: Menu,
  args: { placement: 'bottom-start', label: 'Actions', items: [] },
  argTypes: { placement: { control: 'select', options: ['bottom-start', 'bottom-end', 'bottom', 'top-start', 'top-end', 'top', 'right-start', 'left-start'] } },
  parameters: docs(`
A list of actions behind one button: the actions of a row, the overflow of a toolbar. Choices of a value belong in a Select.

The trigger is any element of the app that takes the \`props\` of the slot. Arrows move between items, Home and End jump, letters find an item, Escape closes and returns the focus. An item with \`tone: 'negative'\` is red and should ask before it acts.
`),
} satisfies Meta<typeof Menu>

export default meta
type Story = StoryObj<typeof meta>

const items = () => {
  const toast = useToast()
  return [
    { label: 'Call', shortcut: 'C', onSelect: () => toast.add({ title: 'Calling +374 91 204 118' }) },
    { label: 'Move visit', shortcut: 'M' },
    { label: 'Send SMS', disabled: true },
    { label: 'Delete patient', tone: 'negative' as const, separated: true },
  ]
}

export const Playground: Story = {
  render: args => ({
    components: { Menu, Button, Icon },
    setup: () => ({ args, items: items() }),
    template: `
      <Menu v-bind="args" :items="items">
        <template #trigger="{ props }"><Button v-bind="props" variant="outline" tone="neutral">Actions<template #trailing><Icon name="chevronDown" /></template></Button></template>
      </Menu>`,
  }),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: /Actions/ })
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    const menu = await within(document.body).findByRole('menu')
    await waitFor(() => expect(menu).toBeVisible())
    await userEvent.keyboard('{ArrowDown}')
    await expect(within(menu).getByRole('menuitem', { name: /Move visit/ })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect(trigger).toHaveFocus()
  },
}

export const RowActions: Story = {
  parameters: note('An icon button in a table row: square, ghost, small, named by aria-label.'),
  render: () => ({
    components: { Menu, Button, Icon },
    setup: () => ({ items: items() }),
    template: `
      <div class="sb-card sb-row" style="justify-content: space-between; max-width: 28rem">
        <span>Ani Petrosyan</span>
        <Menu :items="items" label="Actions for Ani Petrosyan">
          <template #trigger="{ props }"><Button v-bind="props" square size="sm" variant="ghost" tone="neutral" aria-label="Actions for Ani Petrosyan"><Icon name="more" /></Button></template>
        </Menu>
      </div>`,
  }),
}
