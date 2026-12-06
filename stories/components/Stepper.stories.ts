import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Stepper } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const steps = [{ title: 'Cart' }, { title: 'Delivery', description: 'Address and time' }, { title: 'Payment' }, { title: 'Done' }]

const meta = {
  title: 'Components/Navigation/Stepper',
  component: Stepper,
  args: { steps, orientation: 'horizontal', linear: true },
  argTypes: { orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  parameters: docs(`
Where a person is in a flow of several steps: checkout, onboarding, a long form. \`v-model\` is the index of the current step. With \`linear\` only steps already passed can be opened again. A step can be \`invalid\` or \`disabled\`. Screen readers hear the state of each step, the current one has \`aria-current="step"\`.
`),
  render: args => ({ components: kit, setup: () => ({ args, step: ref(1) }), template: '<Stepper v-model="step" v-bind="args" />' }),
} satisfies Meta<typeof Stepper>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Wizard: Story = {
  render: () => ({
    components: kit,
    setup: () => ({ step: ref(1), steps: [{ title: 'Account' }, { title: 'Team', invalid: true, description: 'Invite at least one person' }, { title: 'Billing' }] }),
    template: `
      <Split side="start" aside-width="14rem">
        <template #aside><Stepper v-model="step" :steps="steps" orientation="vertical" :linear="false" label="Setup" /></template>
        <Card :title="steps[step].title" :level="2">
          <template #footer>
            <Button variant="outline" tone="neutral" :disabled="step === 0" @click="step--">Back</Button>
            <Button :disabled="step === steps.length - 1" @click="step++">Next</Button>
          </template>
        </Card>
      </Split>`,
  }),
}
