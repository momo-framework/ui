import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { FileUpload } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/FileUpload',
  component: FileUpload,
  args: { accept: 'application/pdf, image/*', multiple: true, maxBytes: 5 * 1024 * 1024 },
  parameters: docs(`
A drop zone over a native file input: a click or Enter opens the file dialog, a drop takes the files, the list shows each with its size and a remove button. \`accept\`, \`maxBytes\` and \`maxFiles\` are checked before a file joins the list; a refused file comes out of the \`refuse\` event with the reason, so the page can say it in a toast.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, files: ref<File[]>([]) }),
    template: '<Field label="Documents of the patient"><FileUpload v-bind="args" v-model="files" /></Field>',
  }),
} satisfies Meta<typeof FileUpload>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!
    await userEvent.upload(input, new File(['%PDF'], 'passport.pdf', { type: 'application/pdf' }))
    await expect(within(canvasElement).getByText('passport.pdf')).toBeVisible()
  },
}

export const Single: Story = {
  args: { multiple: false, accept: 'image/*', label: 'Choose a photo', hint: 'PNG or JPG up to 5 MB' },
  parameters: note('One file: a new one replaces the old.'),
}
