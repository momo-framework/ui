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
