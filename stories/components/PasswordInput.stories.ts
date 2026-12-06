import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { PasswordInput } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Forms/PasswordInput',
  component: PasswordInput,
  args: { meter: false, rules: false, minLength: 12, autocomplete: 'current-password', disabled: false, invalid: false },
  parameters: docs(`
A password with an eye to show it, a warning while Caps Lock is on, and on request a strength bar and rules that tick as the person types.

- \`autocomplete="new-password"\` on sign up and reset, \`current-password\` on sign in, so the password manager offers the right thing.
- \`rules\` takes \`true\` for the four rules of the kit (length from \`minLength\`, both cases, a digit, a symbol) or a list of \`{ label, test }\` of the app.
- The strength bar and the rules show up with the first character, not on an empty field.
- Labels, the error and the hint come from the \`Field\` around it.
`),
  render: args => ({ components: kit, setup: () => ({ args, value: ref('') }), template: '<div class="sb-form"><Field label="Password"><PasswordInput v-bind="args" v-model="value" /></Field></div>' }),
}

export default meta
type Story = StoryObj

export const Playground: Story = {}

export const SignUp: Story = {
  parameters: note('A new password: the bar and the rules fill as the person types.'),
  render: () => ({
    components: kit,
    setup: () => ({ value: ref('Yerevan') }),
    template: '<div class="sb-form"><Field label="New password" required><PasswordInput v-model="value" autocomplete="new-password" meter rules /></Field></div>',
  }),
}

export const OwnRules: Story = {
  parameters: note('Rules of the app replace the four of the kit.'),
  render: () => ({
    components: kit,
    setup: () => ({
      value: ref('smile2026'),
      rules: [
        { label: 'At least 8 characters', test: (v: string) => v.length >= 8 },
        { label: 'Not the name of the clinic', test: (v: string) => !/smile/i.test(v) },
      ],
    }),
    template: '<div class="sb-form"><Field label="PIN for the desk"><PasswordInput v-model="value" autocomplete="new-password" :rules="rules" /></Field></div>',
  }),
}

export const States: Story = {
  render: () => ({
    components: kit,
    template: `
      <div class="sb-form">
        <Field label="With an icon"><PasswordInput model-value="secret"><template #leading><Icon name="lucide:lock" /></template></PasswordInput></Field>
        <Field label="Wrong" error="The password does not match this email"><PasswordInput model-value="wrong" /></Field>
        <Field label="Disabled" disabled><PasswordInput model-value="hidden" /></Field>
      </div>`,
  }),
}
