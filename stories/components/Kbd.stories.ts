import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Kbd } from '../../src/index.ts'
import { docs } from '../kit.ts'

const meta = {
  title: 'Components/Display/Kbd',
  component: Kbd,
  args: { keys: ['Ctrl', 'K'] },
  parameters: docs('A key or a shortcut, in hints and menus. Each key of `keys` gets its own box; shortcuts stay left to right on an RTL page.'),
  render: args => ({ components: { Kbd }, setup: () => ({ args }), template: '<p style="margin:0">Search patients <Kbd v-bind="args" />, close with <Kbd>Esc</Kbd></p>' }),
} satisfies Meta<typeof Kbd>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const InMenuAndHint: Story = {
  parameters: { docs: { description: { story: 'Shortcuts inside text, a single key and a key with a long name. On an RTL page the order of the keys stays the same.' } } },
  render: () => ({
    components: { Kbd },
    template: `
      <div class="sb-stack-sm">
        <p style="margin:0">Save <Kbd :keys="['Ctrl', 'S']" /></p>
        <p style="margin:0">Next field <Kbd>Tab</Kbd>, previous <Kbd :keys="['Shift', 'Tab']" /></p>
        <p style="margin:0">Open the palette <Kbd :keys="['Ctrl', 'Shift', 'P']" /></p>
        <p style="margin:0">Confirm <Kbd>Enter</Kbd></p>
      </div>`,
  }),
}
