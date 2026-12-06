import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ConcreteComponent } from 'vue'
import { List } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const items = [
  { key: 1, title: 'Chrome · Linux', description: '10.0.0.12 · now', icon: 'lucide:monitor' },
  { key: 2, title: 'Safari · iOS', description: '37.252.80.4 · 2 hours ago', icon: 'lucide:smartphone' },
  { key: 3, title: 'Unknown device', description: '37.252.80.9 · 3 days ago', icon: 'lucide:circle-help' },
]

const meta: Meta = {
  title: 'Components/Data/List',
  component: List as unknown as ConcreteComponent,
  args: { items, label: 'Devices' },
  parameters: docs(`
Rows read as a whole: an icon of what it is, a title, one line under it and an action on the end. Rows are split by a thin line. A badge goes beside the title through the \`title\` slot, buttons through \`actions\`.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args }),
    template: `
      <div class="sb-card" style="max-width: 44rem">
        <List v-bind="args">
          <template #title="{ item }">{{ item.title }}<Badge v-if="item.key === 1" tone="positive">This device</Badge></template>
          <template #actions="{ item }"><Button v-if="item.key !== 1" variant="ghost" tone="negative" size="sm">End</Button></template>
        </List>
      </div>`,
  }),
}
export default meta

export const Playground: StoryObj = {}

export const Plain: StoryObj = {
  args: { items: [{ key: 1, title: 'Reminders by SMS' }, { key: 2, title: 'Reminders by email' }, { key: 3, title: 'Weekly report' }], label: 'Notifications' },
  parameters: { docs: { description: { story: 'Rows with a title only, without an icon or a line under it.' } } },
}

export const LongText: StoryObj = {
  args: {
    items: [
      { key: 1, title: 'Firefox 140 on a shared computer at the reception desk of the second floor of the clinic', description: '2a02:4780:10:5::1 · 14 days ago, last activity in the schedule of Dr. Hakobyan', icon: 'lucide:monitor' },
      { key: 2, title: 'Safari · iOS', description: '37.252.80.4 · 2 hours ago', icon: 'lucide:smartphone' },
    ],
    label: 'Devices',
  },
  parameters: { docs: { description: { story: 'A long title and a long line under it wrap inside the row, the action stays on the end.' } } },
}

export const Empty: StoryObj = {
  parameters: { docs: { description: { story: 'An empty List is an empty list element with no rows. Put an EmptyState in its place that says why it is empty.' } } },
  render: () => ({
    components: kit,
    setup: () => ({ devices: [] }),
    template: `
      <div class="sb-card" style="max-width: 44rem">
        <List v-if="devices.length" :items="devices" label="Devices" />
        <EmptyState v-else title="No other devices" description="You are signed in only on this one." />
      </div>`,
  }),
}
