import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Field } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/Field',
  component: Field,
  args: { label: 'Phone', hint: '8 digits after +374', error: '', required: false, optional: false, disabled: false },
  parameters: docs(`
The label, the hint and the error around one control. The control inside takes its id, \`aria-describedby\`, \`aria-invalid\`, \`required\` and \`disabled\` from the field, so nothing is wired by hand.

Labels sit above the control, so a long label does not squeeze the input on a phone. An error says what is wrong and how to fix it, and replaces the hint while it is there. Mark the required fields, or with \`optional\` the optional ones in a form where most are required.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, phone: ref('91 204') }),
    template: '<div class="sb-form"><Field v-bind="args"><Input v-model="phone" type="tel"><template #leading>+374</template></Input></Field></div>',
  }),
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Error: Story = {
  args: { error: 'Phone needs 8 digits after +374, now there are 5' },
  parameters: note('The message is read with the input by screen readers and the frame turns red; colour is never the only signal.'),
}

export const RequiredAndOptional: Story = {
  render: () => ({
    components: kit,
    template: `
      <div class="sb-form">
        <Field label="Full name" required><Input /></Field>
        <Field label="Email" optional hint="For the receipt"><Input type="email" /></Field>
        <Field label="Card number" disabled hint="Filled from the insurance"><Input model-value="4111 1111 1111 1111" /></Field>
      </div>`,
  }),
}

export const AnyControl: Story = {
  parameters: note('Field works with every control of the kit, and with groups: radios and segments take their name from the label through aria-labelledby.'),
  render: () => ({
    components: kit,
    setup: () => ({ kind: ref('first'), doctor: ref(null), note: ref('') }),
    template: `
      <div class="sb-form">
        <Field label="Kind of visit"><RadioGroup v-model="kind" orientation="horizontal" :options="[{ value: 'first', label: 'First' }, { value: 'repeat', label: 'Repeat' }]" /></Field>
        <Field label="Doctor" error="Choose a doctor to book the visit"><Select v-model="doctor" :options="[{ value: 1, label: 'Dr. Hakobyan' }]" /></Field>
        <Field label="Note" optional><Textarea v-model="note" autosize /></Field>
      </div>`,
  }),
}

export const Subscription: Story = {
  parameters: note('A page of a subscription: the plan, the seats and a promo code that the server refused.'),
  render: () => ({
    components: kit,
    setup: () => ({ plan: ref('year'), seats: ref(5), code: ref('SPRING25') }),
    template: `
      <div class="sb-form">
        <Field label="Billing" hint="A year costs as much as 10 months"><SegmentedControl v-model="plan" :options="[{ value: 'month', label: 'Monthly' }, { value: 'year', label: 'Yearly' }]" /></Field>
        <Field label="Seats" hint="3 of 5 are taken"><NumberInput v-model="seats" :min="3" :max="50" /></Field>
        <Field label="Promo code" optional error="SPRING25 ended on 31 May 2026"><Input v-model="code" /></Field>
      </div>`,
  }),
}
