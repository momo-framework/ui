import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Divider } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Layout/Divider',
  component: Divider,
  args: { orientation: 'horizontal', align: 'start' },
  argTypes: { orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] }, align: { control: 'inline-radio', options: ['start', 'center'] } },
  parameters: docs('A line between groups that space alone does not separate. With text it names the group below: "Earlier visits". Vertical between items of a toolbar.'),
  render: args => ({ components: { Divider }, setup: () => ({ args }), template: '<div class="sb-narrow"><Divider v-bind="args">Earlier visits</Divider></div>' }),
} satisfies Meta<typeof Divider>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const All: Story = {
  render: () => ({
    components: kit,
    template: `
      <div class="sb-stack sb-narrow">
        <Divider />
        <Divider>Earlier visits</Divider>
        <Divider align="center">or</Divider>
        <div class="sb-row" style="height: 2rem"><Button size="sm" variant="ghost" tone="neutral">Call</Button><Divider orientation="vertical" /><Button size="sm" variant="ghost" tone="neutral">SMS</Button></div>
      </div>`,
  }),
}
