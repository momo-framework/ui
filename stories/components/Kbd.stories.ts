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
