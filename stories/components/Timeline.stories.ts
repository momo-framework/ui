import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Timeline } from '../../src/index.ts'
import { history } from '../data.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Data/Timeline',
  component: Timeline,
  args: { items: history },
  parameters: docs('The history of a record, newest first: calls, visits, changes of status. Each event carries words; the colour of its dot only repeats them. `time` is written for the reader, `datetime` for machines.'),
  render: args => ({ components: { Timeline }, setup: () => ({ args }), template: '<div class="sb-card" style="max-width: 32rem"><Timeline v-bind="args" /></div>' }),
} satisfies Meta<typeof Timeline>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const CustomItem: Story = {
  parameters: note('The item slot takes any markup: who did it, a link to the recording.'),
  render: () => ({
    components: kit,
    setup: () => ({ items: history.slice(0, 2) }),
    template: `
      <div class="sb-card" style="max-width: 32rem">
        <Timeline :items="items">
          <template #item="{ item }">
            <div class="sb-row" style="justify-content: space-between"><strong style="font-weight: var(--m-font-weight-medium)">{{ item.title }}</strong><span class="sb-caption">{{ item.time }}</span></div>
            <div class="sb-row" style="margin-top:.25rem"><Avatar name="Lilit Sargsyan" size="sm" /><span style="color: var(--m-text-muted); font-size: var(--m-font-size-sm)">Lilit Sargsyan, operator</span></div>
          </template>
        </Timeline>
      </div>`,
  }),
}
