import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { NumberInput } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Forms/NumberInput',
  component: NumberInput,
  args: { min: 0, max: 99, step: 1, size: 'md', controls: true, disabled: false, readonly: false, invalid: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
  parameters: docs(`
A number with steps: quantity in a cart, guests, a price, a dose. It is a \`spinbutton\`: arrows step by \`step\`, Page Up and Page Down by \`bigStep\` (ten steps), Home and End jump to the bounds. Typed text is read in the language of the page (a comma in Russian and Armenian), clamped and rounded to the step when the field loses the focus or on Enter. An empty field gives \`null\`.
`),
  render: args => ({ components: kit, setup: () => ({ args, value: ref(2) }), template: '<Field label="Quantity" style="max-width: 12rem"><NumberInput v-model="value" v-bind="args" /></Field>' }),
} satisfies Meta<typeof NumberInput>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('spinbutton', { name: 'Quantity' })
    input.focus()
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    await expect(input).toHaveValue('4')
  },
}

export const Formats: Story = {
  render: () => ({
    components: kit,
    setup: () => ({ price: ref(19.9), weight: ref(1.25), guests: ref(null) }),
    template: `
      <Stack gap="md" style="max-width: 14rem">
        <Field label="Price"><NumberInput v-model="price" :step="0.1" :min="0" :format="{ style: 'currency', currency: 'EUR' }" /></Field>
        <Field label="Weight, kg"><NumberInput v-model="weight" :step="0.05" :min="0" size="sm" /></Field>
        <Field label="Guests" hint="Up to 8"><NumberInput v-model="guests" :min="1" :max="8" size="lg" /></Field>
        <Field label="Code"><NumberInput :model-value="4021" :controls="false" readonly /></Field>
      </Stack>`,
  }),
}
