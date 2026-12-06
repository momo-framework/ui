import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { PinInput } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Forms/PinInput',
  component: PinInput,
  args: { length: 6, type: 'numeric', mask: false, size: 'md', invalid: false, disabled: false, label: 'Code from SMS' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] }, type: { control: 'inline-radio', options: ['numeric', 'alphanumeric'] } },
  parameters: docs(`
A one-time code in separate cells. Typing moves forward, Backspace on an empty cell goes back, a pasted or autofilled code (\`autocomplete="one-time-code"\`) fills all cells at once, and \`complete\` fires with the whole code. Cells keep left to right order on an RTL page, as digits of a code do.
`),
  render: args => ({ components: kit, setup: () => ({ args, code: ref('') }), template: '<PinInput v-model="code" v-bind="args" />' }),
} satisfies Meta<typeof PinInput>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const cells = within(canvasElement).getAllByRole('textbox')
    await userEvent.click(cells[0]!)
    await userEvent.keyboard('123')
    await expect(cells[3]).toHaveFocus()
  },
}

export const Variants: Story = {
  render: () => ({
    components: kit,
    template: `
      <Stack gap="lg">
        <Field label="Code" hint="We sent it to +374 •• •• 21"><PinInput :length="4" size="lg" /></Field>
        <Field label="Recovery key" error="The key is wrong"><PinInput :length="6" type="alphanumeric" model-value="AB12" /></Field>
        <PinInput :length="4" mask label="PIN" size="sm" />
      </Stack>`,
  }),
}
