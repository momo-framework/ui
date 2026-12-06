import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ConcreteComponent } from 'vue'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { SegmentedControl } from '../../src/index.ts'
import { docs, note } from '../kit.ts'
import { icon } from '../nav.ts'

const meta: Meta = {
  title: 'Components/Actions/SegmentedControl',
  component: SegmentedControl as unknown as ConcreteComponent,
  args: { size: 'md', block: false, hideLabel: false, disabled: false, label: 'View' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md'] } },
  parameters: docs(`
Switches between two to five views of the same thing: day, week and month of a calendar, a list or a board. It changes what is shown, not data, so a form uses RadioGroup.

It is a radio group: Tab enters at the chosen segment, arrows move the choice and follow the direction of the page.
`),
}
export default meta

export const Playground: StoryObj = {
  render: args => ({
    components: { SegmentedControl },
    setup: () => ({ args, view: ref('week'), options: [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] }),
    template: '<SegmentedControl v-bind="args" v-model="view" :options="options" />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('radio', { name: 'Day' }))
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('radio', { name: 'Week' })).toHaveAttribute('aria-checked', 'true')
  },
}

export const WithIcons: StoryObj = {
  parameters: note('With hideLabel only the icons show and each label names its segment for screen readers.'),
  render: () => ({
    components: { SegmentedControl },
    setup: () => ({
      a: ref('list'),
      b: ref('list'),
      options: [{ value: 'list', label: 'List', icon: icon('list') }, { value: 'board', label: 'Board', icon: icon('layout-grid') }, { value: 'calendar', label: 'Calendar', icon: icon('calendar') }],
    }),
    template: '<div class="sb-row" style="gap: 1.5rem"><SegmentedControl v-model="a" :options="options" label="Layout" /><SegmentedControl v-model="b" :options="options" label="Layout" hide-label size="sm" /></div>',
  }),
}

export const Block: StoryObj = {
  render: () => ({
    components: { SegmentedControl },
    setup: () => ({ v: ref('all'), options: [{ value: 'all', label: 'All calls' }, { value: 'missed', label: 'Missed' }, { value: 'out', label: 'Outgoing' }, { value: 'off', label: 'Archived', disabled: true }] }),
    template: '<div style="max-width: 32rem"><SegmentedControl v-model="v" :options="options" label="Calls" block /></div>',
  }),
}
