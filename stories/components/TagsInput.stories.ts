import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { TagsInput } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/TagsInput',
  component: TagsInput,
  args: { placeholder: 'Type and press Enter', unique: true },
  parameters: docs(`
A list of short words in one field: allergies, labels, e-mail addresses. Enter or a comma adds the word, Backspace in an empty field removes the last one, a pasted line is split by commas. \`max\` stops the field and \`unique\` refuses a second copy; both say why through the \`refuse\` event.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, tags: ref(['Penicillin']) }),
    template: '<Field label="Allergies"><TagsInput v-bind="args" v-model="tags" label="Allergies" /></Field>',
  }),
} satisfies Meta<typeof TagsInput>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByRole('textbox', { name: 'Allergies' }), 'Latex{Enter}')
    await expect(canvas.getByText('Latex')).toBeVisible()
  },
}

export const Limited: Story = {
  args: { max: 3 },
  parameters: note('At three words the field turns off and says why on hover.'),
}
