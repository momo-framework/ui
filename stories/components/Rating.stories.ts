import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { Rating } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/Rating',
  component: Rating,
  args: { max: 5, readonly: false, disabled: false },
  parameters: docs(`
A score from one to \`max\`, a star per point. Every star is a native radio button, so the arrows move between them in both directions of the page and a screen reader says "3 of 5". \`readonly\` shows a score as one image with its value in words.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, value: ref(3) }),
    template: '<Field label="How was the visit?"><Rating v-bind="args" v-model="value" /></Field>',
  }),
} satisfies Meta<typeof Rating>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('radio', { name: '5 of 5' }))
    await expect(canvas.getByRole('radio', { name: '5 of 5' })).toBeChecked()
  },
}

export const ReadOnly: Story = {
  args: { readonly: true },
  parameters: note('A score in a list of doctors: one image, no Tab stop.'),
}
