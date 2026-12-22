import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { FileUpload, useUploads } from '../../src/index.ts'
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

export const Queue: Story = {
  parameters: note('`useUploads` sends two files at once here. Canceling one does not touch the others, a failed or canceled one can be sent again. The page decides how a file is sent; this one only pretends to.'),
  render: () => ({
    components: kit,
    setup() {
      const tries = new Map<string, number>()
      const queue = useUploads(async (file, { signal, progress }) => {
        const attempt = (tries.get(file.name) ?? 0) + 1
        tries.set(file.name, attempt)
        for (let percent = 0; percent <= 100; percent += 20) {
          if (signal.aborted || (file.name === 'xray.pdf' && attempt === 1 && percent > 40)) {
            throw new Error('stopped')
          }
          progress(percent)
          await new Promise(resolve => setTimeout(resolve, file.name === 'passport.pdf' && attempt === 1 ? 2_000 : 15))
        }
      }, { parallel: 2 })
      const words = { waiting: 'Waiting', sending: 'Sending', done: 'Sent', failed: 'Failed', canceled: 'Canceled' }
      return { ...queue, words }
    },
    template: `
      <Stack gap="md">
        <Field label="Documents of the patient"><FileUpload :model-value="[]" multiple @update:model-value="add" /></Field>
        <Stack v-for="upload in uploads" :key="upload.id" direction="row" gap="sm" align="center" :data-testid="upload.file.name">
          <Progress :value="upload.progress" :label="upload.file.name" size="sm" style="flex: 1; min-width: 0" />
          <Text as="span" size="sm" tone="muted">{{ words[upload.state] }}</Text>
          <Button v-if="upload.state === 'sending' || upload.state === 'waiting'" size="sm" variant="ghost" tone="neutral" :aria-label="'Cancel ' + upload.file.name" @click="cancel(upload)">Cancel</Button>
          <Button v-else-if="upload.state !== 'done'" size="sm" variant="ghost" :aria-label="'Try again ' + upload.file.name" @click="retry(upload)">Try again</Button>
        </Stack>
      </Stack>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!
    await userEvent.upload(input, ['passport.pdf', 'xray.pdf', 'receipt.pdf'].map(name => new File(['%PDF'], name, { type: 'application/pdf' })))
    await waitFor(() => expect(canvas.getByTestId('xray.pdf')).toHaveTextContent('Failed'))
    await waitFor(() => expect(canvas.getByTestId('receipt.pdf')).toHaveTextContent('Sent'))
    await expect(canvas.getByTestId('passport.pdf')).toHaveTextContent('Sending')
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel passport.pdf' }))
    await expect(canvas.getByTestId('passport.pdf')).toHaveTextContent('Canceled')
    await userEvent.click(canvas.getByRole('button', { name: 'Try again xray.pdf' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Try again passport.pdf' }))
    await waitFor(() => expect(canvas.getAllByText('Sent')).toHaveLength(3))
  },
}
