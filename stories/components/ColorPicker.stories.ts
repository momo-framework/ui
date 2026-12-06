import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { ColorPicker } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Forms/ColorPicker',
  component: ColorPicker,
  args: { swatches: ['#2563eb', '#16a34a', '#dc2626', '#f59e0b', '#7c3aed'] },
  parameters: docs(`
A colour as \`#rrggbb\`: the native picker of the system, a field for a hex code (three digits are expanded, a wrong code goes back) and swatches of the brand. \`hex: false\` leaves the picker and the swatches only, for people who choose a colour and never type one. The value is always six lower-case digits.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, color: ref('#2563eb') }),
    template: '<Field label="Colour of the department"><ColorPicker v-bind="args" v-model="color" /></Field>',
  }),
} satisfies Meta<typeof ColorPicker>

export default meta
type Story = StoryObj<typeof meta>

export const Palette: Story = {
  args: { hex: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: '#dc2626' }))
    await expect(canvas.queryByRole('textbox', { name: 'Hex code' })).toBeNull()
  },
}

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: '#16a34a' }))
    await expect(canvas.getByRole('textbox', { name: 'Hex code' })).toHaveValue('#16a34a')
  },
}
