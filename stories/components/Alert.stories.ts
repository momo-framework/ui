import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Alert } from '../../src/index.ts'
import { tones } from '../data.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Feedback/Alert',
  component: Alert,
  args: { tone: 'warning', title: 'Two visits overlap', dismissible: false },
  argTypes: { tone: { control: 'select', options: tones } },
  parameters: docs('A message that stays on the page while its reason is there: an overlap in the schedule, a line that is down. It says what happened and what to do. negative and warning are announced at once (`role="alert"`), the rest politely. Something that just happened and passes is a toast.'),
  render: args => ({ components: { Alert }, setup: () => ({ args }), template: '<div class="sb-narrow"><Alert v-bind="args">Dr. Hakobyan has visits at 10:30 and 10:45. Move one of them.</Alert></div>' }),
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Tones: Story = {
  render: () => ({
    components: kit,
    template: `
      <div class="sb-stack-sm sb-narrow">
        <Alert tone="info" title="New price list from 1 December">Prices of 14 services change. The old ones stay on visits booked before.</Alert>
        <Alert tone="positive" title="Line 2 is back">Calls go through again.</Alert>
        <Alert tone="warning" title="Two visits overlap">Dr. Hakobyan has visits at 10:30 and 10:45.</Alert>
        <Alert tone="negative" title="The call was not saved" dismissible>
          The PBX did not answer. The call is in Call back.
          <template #actions><Button size="sm" variant="outline" tone="neutral">Try again</Button></template>
        </Alert>
      </div>`,
  }),
}
