import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ToastViewport, useToast } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Feedback/Toast',
  component: ToastViewport,
  parameters: docs(`
Short messages about what just happened: saved, sent, failed. \`useToast()\` adds them to one queue for the whole app, \`<ToastViewport>\` shows them where the layout puts it.

A toast pauses while the pointer or the focus is on it. An error stays until it is closed, because a person must read why. An action ("Undo") closes the toast after it runs.
`),
}
export default meta

export const Playground: StoryObj = {
  render: () => ({
    components: kit,
    setup() {
      const toast = useToast()
      return {
        saved: () => toast.add({ tone: 'positive', title: 'Patient saved' }),
        call: () => toast.add({ tone: 'info', title: 'Incoming call', description: '+374 91 204 118, line 2' }),
        undo: () => toast.add({ title: 'Visit cancelled', description: 'Ani Petrosyan, 10:30', action: { label: 'Undo', onClick: () => toast.add({ tone: 'positive', title: 'Visit restored' }) } }),
        fail: () => toast.add({ tone: 'negative', title: 'Could not save', description: 'The server did not answer. Your input is kept, try again in a minute.' }),
        warn: () => toast.add({ tone: 'warning', title: 'Slow connection', description: 'Changes are saved with a delay.' }),
      }
    },
    template: `
      <div class="sb-row">
        <Button variant="soft" tone="positive" @click="saved">Saved</Button>
        <Button variant="soft" tone="info" @click="call">Incoming call</Button>
        <Button variant="soft" tone="neutral" @click="undo">With undo</Button>
        <Button variant="soft" tone="warning" @click="warn">Warning</Button>
        <Button variant="soft" tone="negative" @click="fail">Error, stays</Button>
      </div>`,
  }),
}
