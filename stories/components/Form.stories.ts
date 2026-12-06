import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { Form } from '../../src/index.ts'
import type { Rule } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Forms/Form',
  component: Form,
  parameters: docs(`
A form that checks every \`Field\` inside it before it sends. A field takes part when it has \`:value\` and \`required\` or \`:rules\`; a rule returns the error as a string.

Nothing is red before the first try: an error shows once the focus leaves the field or after a submit, and goes away as soon as the value is right. A failed submit moves the focus to the first wrong control, so a screen reader reads its error at once.
`),
}
export default meta

const phone: Rule = value => (/^\+?[\d\s()-]{8,}$/.test(String(value)) ? true : 'Write the phone with the code, such as +374 91 204 118')

export const Booking: StoryObj = {
  render: () => ({
    components: kit,
    setup() {
      const name = ref('')
      const tel = ref('')
      const doctor = ref<string | null>(null)
      const agree = ref(false)
      const sent = ref(false)
      const busy = ref(false)
      const send = () => {
        busy.value = true
        setTimeout(() => {
          busy.value = false
          sent.value = true
        }, 600)
      }
      return { name, tel, doctor, agree, sent, busy, send, phone: [phone], doctors: [{ value: 'hakobyan', label: 'Dr. Hakobyan' }, { value: 'sargsyan', label: 'Dr. Sargsyan' }] }
    },
    template: `
      <Form :disabled="busy" class="sb-form" @submit="send">
        <Stack gap="md">
          <Field label="Full name" :value="name" required><Input v-model="name" autocomplete="name" /></Field>
          <Field label="Phone" hint="We call back to confirm the visit" :value="tel" :rules="phone" required><Input v-model="tel" type="tel" autocomplete="tel" /></Field>
          <Field label="Doctor" :value="doctor" required><Select v-model="doctor" :options="doctors" placeholder="Pick a doctor" /></Field>
          <Field :value="agree" required><Checkbox v-model="agree">I agree to the processing of my data</Checkbox></Field>
          <Stack direction="row" gap="sm">
            <Button type="submit" :loading="busy">Book the visit</Button>
            <Button type="reset" variant="ghost" tone="neutral">Clear the errors</Button>
          </Stack>
          <Alert v-if="sent" tone="positive" title="Booked">We will call you within an hour.</Alert>
        </Stack>
      </Form>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Book the visit' }))
    await expect(canvas.getByRole('textbox', { name: /Full name/ })).toHaveFocus()
    await expect(canvas.getByRole('textbox', { name: /Full name/ })).toHaveAccessibleDescription('Fill in this field')
    await userEvent.type(canvas.getByRole('textbox', { name: /Full name/ }), 'Ani Petrosyan')
    await expect(canvas.getByRole('textbox', { name: /Full name/ })).not.toHaveAttribute('aria-invalid')
    await userEvent.click(canvas.getByRole('button', { name: 'Clear the errors' }))
  },
}
