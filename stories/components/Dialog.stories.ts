import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { Dialog } from '../../src/index.ts'
import { doctors } from '../data.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Overlays/Dialog',
  component: Dialog,
  args: { title: 'Cancel the visit?', description: 'The patient gets an SMS about it.', size: 'sm', position: 'center', dismissible: true, closable: true },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'xl'] },
    position: { control: 'inline-radio', options: ['center', 'end', 'start', 'right', 'left'] },
  },
  parameters: docs(`
A task that needs the whole attention: a form to create, a question before an action. \`position="end"\` turns it into a side panel over the page, a patient card next to the list; \`end\` and \`start\` follow the direction of the page.

The dialog takes the focus, keeps Tab inside, locks the scroll of the page and gives the focus back to what opened it. Escape and a click on the backdrop close it; a form with unsaved input sets \`dismissible: false\`. For a yes or no question use \`useConfirm()\`.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, open: ref(false) }),
    template: `
      <div>
        <Button @click="open = true">Open dialog</Button>
        <Dialog v-bind="args" v-model:open="open">
          <template #footer="{ close }"><Button variant="outline" tone="neutral" @click="close">Keep</Button><Button tone="negative" @click="close">Cancel visit</Button></template>
        </Dialog>
      </div>`,
  }),
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole('button', { name: 'Open dialog' })
    await userEvent.click(opener)
    const dialog = await within(document.body).findByRole('dialog', { name: 'Cancel the visit?' })
    await expect(dialog).toContainElement(document.activeElement as HTMLElement)
    const close = dialog.querySelector('[data-part="close"]')!.getBoundingClientRect()
    await expect(close.width).toBeCloseTo(close.height, 2)
    await expect(close.width).toBeGreaterThanOrEqual(40)
    await userEvent.keyboard('{Escape}')
    await expect(opener).toHaveFocus()
  },
}

export const SidePanel: Story = {
  parameters: note('A record next to the list it came from. Switch Direction to RTL: the panel comes from the left, where the line ends.'),
  render: () => ({
    components: kit,
    setup: () => ({ open: ref(false), doctors, doctor: ref('hakobyan') }),
    template: `
      <div>
        <Button variant="outline" tone="neutral" @click="open = true">Open the card</Button>
        <Dialog v-model:open="open" title="Ani Petrosyan" description="Card of the patient" position="end">
          <div class="sb-stack">
            <Field label="Phone"><Input type="tel" model-value="91 204 118"><template #leading>+374</template></Input></Field>
            <Field label="Doctor"><Select v-model="doctor" :options="doctors" /></Field>
            <Field label="Note" optional><Textarea autosize /></Field>
          </div>
          <template #footer="{ close }"><Button variant="outline" tone="neutral" @click="close">Close</Button><Button @click="close">Save</Button></template>
        </Dialog>
      </div>`,
  }),
}

export const Form: Story = {
  parameters: note('dismissible: false keeps a half-filled form from closing on a stray click or Escape; the cross and the buttons still close it.'),
  render: () => ({
    components: kit,
    setup: () => ({ open: ref(false) }),
    template: `
      <div>
        <Button @click="open = true"><template #leading><Icon name="lucide:plus" /></template>New patient</Button>
        <Dialog v-model:open="open" title="New patient" description="Name and phone are enough to book a visit." :dismissible="false">
          <div class="sb-stack">
            <Field label="Full name" required><Input /></Field>
            <Field label="Phone" required hint="8 digits after +374"><Input type="tel"><template #leading>+374</template></Input></Field>
          </div>
          <template #footer="{ close }"><Button variant="outline" tone="neutral" @click="close">Cancel</Button><Button @click="close">Create</Button></template>
        </Dialog>
      </div>`,
  }),
}

export const AboveTheApp: Story = {
  parameters: note('The dialog and every menu opened from it go to the top layer of the browser, so a header of the app with `z-index: 9999` stays under them, and a select inside the dialog opens over it. Without support for `popover` the kit falls back to the layers of `--m-layer-*`.'),
  render: () => ({
    components: kit,
    setup: () => ({ open: ref(false), doctor: ref<string | null>(null), doctors }),
    template: `
      <div>
        <header style="position: fixed; inset-block-start: 0; inset-inline: 0; z-index: 9999; padding: 0.5rem 1rem; background: var(--m-surface-raised); border-block-end: 1px solid var(--m-border-default)">A header with z-index 9999</header>
        <div style="padding-block-start: 3rem"><Button @click="open = true">Book a visit</Button></div>
        <Dialog v-model:open="open" title="Book a visit">
          <Field label="Doctor"><Select v-model="doctor" :options="doctors" /></Field>
        </Dialog>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body)
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Book a visit' }))
    const dialog = await page.findByRole('dialog')
    const layer = dialog.closest('[data-scope="dialog"][data-part="root"]') as HTMLElement
    await expect(layer.matches(':popover-open')).toBe(true)
    await userEvent.click(page.getByRole('combobox', { name: 'Doctor' }))
    const listbox = await page.findByRole('listbox')
    await expect(listbox.closest('[popover]')?.matches(':popover-open')).toBe(true)
    await userEvent.keyboard('{Escape}')
    await userEvent.keyboard('{Escape}')
  },
}
