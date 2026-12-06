import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Skeleton } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Feedback/Skeleton and Spinner',
  component: Skeleton,
  args: { lines: 3, circle: false },
  parameters: docs('Skeleton holds the shape of content that is on its way, so the page does not jump when it arrives. Spinner says that something works where there is no shape to hold: a button, a field that searches. Both are hidden from screen readers or named, never both.'),
  render: args => ({ components: { Skeleton }, setup: () => ({ args }), template: '<div class="sb-card sb-narrow"><Skeleton v-bind="args" /></div>' }),
} satisfies Meta<typeof Skeleton>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Card: Story = {
  parameters: note('The skeleton of a patient card: avatar, name, two lines.'),
  render: () => ({
    components: kit,
    template: `
      <div class="sb-card" style="display:flex; gap: 1rem; max-width: 28rem">
        <Skeleton circle width="2.5rem" />
        <div style="flex:1" class="sb-stack-sm"><Skeleton width="40%" height="1em" /><Skeleton :lines="2" /></div>
      </div>`,
  }),
}

export const Spinners: Story = {
  render: () => ({
    components: kit,
    template: '<div class="sb-row" style="gap:1.5rem; color: var(--m-primary-text)"><Spinner size="sm" /><Spinner /><Spinner size="lg" label="Loading the schedule" /></div>',
  }),
}
