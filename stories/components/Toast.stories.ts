import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ToastViewport, useToast } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Feedback/Toast',
  component: ToastViewport,
  parameters: docs(`
Short messages about what just happened: saved, sent, failed. \`useToast()\` adds them to one queue for the whole app, \`<ToastViewport>\` shows them where the layout puts it.

A toast closes after 2 seconds and pauses while the pointer or the focus is on it. An error stays until it is closed: a failure that vanished on its own is easy to miss, and WCAG 2.2.1 asks to let the person take their time. \`duration: 0\` keeps any toast, \`duration: 4000\` gives an error a timer back. An action ("Undo") closes the toast after it runs.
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
        stay: () => toast.add({ tone: 'info', title: 'New version is ready', description: 'Reload the page to get it.', duration: 0 }),
      }
    },
    template: `
      <div class="sb-row">
        <Button variant="soft" tone="positive" @click="saved">Saved</Button>
        <Button variant="soft" tone="info" @click="call">Incoming call</Button>
        <Button variant="soft" tone="neutral" @click="undo">With undo</Button>
        <Button variant="soft" tone="warning" @click="warn">Warning</Button>
        <Button variant="soft" tone="negative" @click="fail">Error</Button>
        <Button variant="outline" tone="info" @click="stay">Info until closed</Button>
      </div>`,
  }),
}
