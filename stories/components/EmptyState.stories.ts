import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { EmptyState } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Feedback/EmptyState',
  component: EmptyState,
  args: { title: 'No missed calls', description: 'Calls nobody answered show up here, with a button to call back.' },
  parameters: docs('What is missing, in the words of the product, why, and the way forward. An empty list after a filter says that the filter hides everything and offers to reset it.'),
  render: args => ({
    components: kit,
    setup: () => ({ args }),
    template: '<div class="sb-card sb-narrow"><EmptyState v-bind="args"><template #icon><Icon name="lucide:phone" /></template><template #actions><Button variant="outline" tone="neutral">Open all calls</Button></template></EmptyState></div>',
  }),
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const AfterFilter: Story = {
  args: { title: 'Nobody matches the filter', description: 'No patients of Dr. Grigoryan with debt.' },
  render: args => ({
    components: kit,
    setup: () => ({ args }),
    template: '<div class="sb-card sb-narrow"><EmptyState v-bind="args"><template #icon><Icon name="lucide:funnel" /></template><template #actions><Button variant="soft">Reset filters</Button></template></EmptyState></div>',
  }),
}
