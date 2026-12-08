import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { DurationInput } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Forms/DurationInput',
  component: DurationInput,
  args: { min: 5, max: 720, step: 5, size: 'md', clearable: false, disabled: false, invalid: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
  parameters: docs(`
A length of time: a service, a visit, a break. The value is minutes. Typing takes \`90\`, \`1:30\` or \`1 h 30 min\`, the field shows the length in words of the language; the button opens the usual lengths. Arrows step by \`step\`, with Shift by an hour.
`),
  render: args => ({ components: kit, setup: () => ({ args, value: ref(90) }), template: '<Field label="Length" style="max-width: 16rem"><DurationInput v-model="value" v-bind="args" /></Field>' }),
} satisfies Meta<typeof DurationInput>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Length' })
    await userEvent.clear(input)
    await userEvent.type(input, '45{Enter}')
    await expect(input).toHaveValue('45 min')
  },
}

export const Sizes: Story = {
  render: () => ({
    components: kit,
    setup: () => ({ short: ref(15), long: ref(150), none: ref(null) }),
    template: `
      <Stack gap="md" style="max-width: 16rem">
        <Field label="Break"><DurationInput v-model="short" size="sm" :presets="[10, 15, 30]" /></Field>
        <Field label="Surgery" hint="Up to 6 hours"><DurationInput v-model="long" :max="360" :step="15" clearable /></Field>
        <Field label="Visit" required><DurationInput v-model="none" size="lg" /></Field>
      </Stack>`,
  }),
}
