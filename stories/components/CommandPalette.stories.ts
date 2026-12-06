import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { CommandPalette } from '../../src/index.ts'
import type { PaletteCommand } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const commands: PaletteCommand[] = [
  { id: 'patient', label: 'New patient', group: 'Patients', hint: 'N', keywords: ['create', 'card'] },
  { id: 'search', label: 'Find a patient', group: 'Patients', hint: '/' },
  { id: 'visit', label: 'Book a visit', group: 'Visits', hint: 'B' },
  { id: 'calendar', label: 'Calendar of the day', group: 'Visits' },
  { id: 'reports', label: 'Reports', group: 'Clinic', disabled: true },
  { id: 'settings', label: 'Settings', group: 'Clinic' },
]

const meta = {
  title: 'Components/Overlays/CommandPalette',
  component: CommandPalette,
  args: { commands },
  parameters: docs(`
Every action of the app behind Ctrl+K or Cmd+K: type a few letters of any word, the arrows choose, Enter runs. The field is a combobox and the list a listbox, so a screen reader follows the active command. A disabled command stays in the list but is skipped by the arrows.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, open: ref(false), ran: ref('') }),
    template: '<div class="sb-stack"><Button @click="open = true">Commands <Kbd>Ctrl K</Kbd></Button><p>Ran: {{ ran || "nothing yet" }}</p><CommandPalette v-bind="args" v-model:open="open" @run="ran = $event.label" /></div>',
  }),
} satisfies Meta<typeof CommandPalette>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /Commands/ }))
    const input = await within(document.body).findByRole('combobox')
    await userEvent.type(input, 'book{Enter}')
    await expect(within(canvasElement).getByText('Ran: Book a visit')).toBeVisible()
  },
}

export const AnyLayout: Story = {
  parameters: note('The shortcut is the physical key: `Ctrl K` opens the palette with a Russian or Armenian layout on too, where the key types a letter of that alphabet.'),
  play: async ({ canvasElement }) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'л', code: 'KeyK', ctrlKey: true, bubbles: true }))
    const box = await within(document.body).findByRole('combobox')
    await waitFor(() => expect(box).toBeVisible())
    await userEvent.keyboard('{Escape}')
    await expect(within(canvasElement).getByText(/Ran:/)).toBeVisible()
  },
}
