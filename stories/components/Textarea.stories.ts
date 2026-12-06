import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Textarea } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Forms/Textarea',
  component: Textarea,
  args: { 'rows': 3, 'autosize': false, 'maxRows': 8, 'invalid': false, 'disabled': false, 'readonly': false, 'aria-label': 'Note' },
  parameters: docs('Several lines of text: a note on a call, a complaint. With `autosize` it grows with the text up to `maxRows`, then scrolls.'),
  render: args => ({ components: { Textarea }, setup: () => ({ args, value: ref('Asked to call back after 15:00.') }), template: '<div class="sb-form"><Textarea v-bind="args" v-model="value" /></div>' }),
}

export default meta
type Story = StoryObj

export const Playground: Story = {}

export const Autosize: Story = {
  parameters: note('Type several lines: the field grows up to four rows, then scrolls.'),
  render: () => ({ components: kit, setup: () => ({ value: ref('') }), template: '<div class="sb-form"><Field label="Call note" optional><Textarea v-model="value" autosize :rows="1" :max-rows="4" /></Field></div>' }),
}
