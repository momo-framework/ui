import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Progress } from '../../src/index.ts'
import { tones } from '../data.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Feedback/Progress',
  component: Progress,
  args: { value: 64, max: 100, tone: 'primary', size: 'md', label: 'Import of patients', showValue: true },
  argTypes: { tone: { control: 'select', options: tones }, size: { control: 'inline-radio', options: ['sm', 'md'] } },
  parameters: docs('How much of a known amount is done: an import of 1 200 patients, the monthly quota of calls. Without a value it runs as indeterminate. When nothing can be measured and space is short, a Spinner says the same.'),
  render: args => ({ components: { Progress }, setup: () => ({ args }), template: '<div class="sb-narrow"><Progress v-bind="args" /></div>' }),
} satisfies Meta<typeof Progress>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Variants: Story = {
  render: () => ({
    components: kit,
    setup: () => ({ tones }),
    template: `
      <div class="sb-stack sb-narrow">
        <Progress label="Uploading files" />
        <Progress :value="92" tone="warning" label="Calls this month: 920 of 1 000" show-value />
        <Progress :value="100" tone="positive" label="Import finished" show-value />
        <Progress :value="30" size="sm" label="Step 1 of 3" />
      </div>`,
  }),
}
