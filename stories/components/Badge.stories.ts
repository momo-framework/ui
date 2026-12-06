import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Badge } from '../../src/index.ts'
import { tones } from '../data.ts'
import { docs } from '../kit.ts'

const meta = {
  title: 'Components/Feedback/Badge',
  component: Badge,
  args: { tone: 'positive', variant: 'soft', dot: true },
  argTypes: { tone: { control: 'select', options: tones }, variant: { control: 'inline-radio', options: ['soft', 'solid', 'outline'] } },
  parameters: docs('A status or a count that only informs: Confirmed, Waiting, 3 new. The word stays, colour is never the only signal. A value a person can remove is a Tag.'),
  render: args => ({ components: { Badge }, setup: () => ({ args }), template: '<Badge v-bind="args">Confirmed</Badge>' }),
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const All: Story = {
  render: () => ({
    components: { Badge },
    setup: () => ({ tones, variants: ['soft', 'solid', 'outline'] }),
    template: `
      <div class="sb-stack-sm">
        <div v-for="v in variants" :key="v" class="sb-row">
          <Badge v-for="t in tones" :key="t" :tone="t" :variant="v" :dot="v === 'soft'">{{ t }}</Badge>
        </div>
      </div>`,
  }),
}
