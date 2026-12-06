import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Panel } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Layout/Panel',
  component: Panel,
  args: { title: 'Visit history', description: 'Last 30 days', flush: false },
  parameters: docs('A surface that groups one topic of a page, with a title, actions and a footer. Material lifts it with a soft shadow, other presets draw a line. `flush` removes the padding of the body for content that runs to the edges.'),
  render: args => ({
    components: kit,
    setup: () => ({ args }),
    template: `
      <Panel v-bind="args" class="sb-narrow">
        <template #actions><Button size="sm" variant="ghost" tone="neutral">Export</Button></template>
        <Skeleton :lines="3" />
        <template #footer><Button size="sm" variant="outline" tone="neutral">Show all</Button></template>
      </Panel>`,
  }),
} satisfies Meta<typeof Panel>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Flush: Story = {
  args: { flush: true, title: 'Calls' },
  parameters: note('A list that runs to the edges of the panel.'),
  render: args => ({
    components: kit,
    setup: () => ({ args }),
    template: `
      <Panel v-bind="args" class="sb-narrow">
        <div v-for="n in 3" :key="n" class="sb-row" style="justify-content: space-between; padding: .75rem var(--m-panel-padding); border-top: 1px solid var(--m-border-subtle)">
          <span>+374 91 204 11{{ n }}</span><Badge :tone="n === 2 ? 'negative' : 'positive'" dot>{{ n === 2 ? 'Missed' : 'Answered' }}</Badge>
        </div>
      </Panel>`,
  }),
}

export const Aside: Story = {
  args: { aside: true, title: 'Password', description: 'Change it when someone else may know it.' },
  parameters: note('A settings section: the title on the left, the form in a box on the right. Sections of one page line up on both edges.'),
  render: args => ({
    components: kit,
    setup: () => ({ args }),
    template: `
      <div style="display: flex; flex-direction: column; gap: 2rem; max-width: 56rem">
        <Panel v-bind="args">
          <Field label="Current password"><Input type="password" /></Field>
          <template #footer><Button size="sm">Save</Button></template>
        </Panel>
        <Panel v-bind="args" title="Devices" description="Where you are signed in." flush>
          <List :items="[{ key: 1, title: 'Chrome · Linux', description: '10.0.0.12 · now', icon: 'lucide:monitor' }]" style="padding-inline: var(--m-panel-padding)" />
        </Panel>
      </div>`,
  }),
}
