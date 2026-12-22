import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { Form } from '../../src/index.ts'
import { rules } from '../../src/rules.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Forms/Form',
  component: Form,
  parameters: docs(`
A form that checks every \`Field\` inside it before it sends. A field takes part when it has a value and \`required\` or \`:rules\`. The value comes from \`:value\` on the field, or from \`:values\` on the form by the \`name\` of the field. A rule returns the error as a string; \`rules.email\`, \`rules.pattern\`, \`rules.minLength\`, \`rules.maxLength\`, \`rules.min\` and \`rules.max\` build the common ones.

Nothing is red before the first try: an error shows once the focus leaves the field or after a submit, and goes away as soon as the value is right. A failed submit moves the focus to the first wrong control, so a screen reader reads its error at once.
`),
}
export default meta

const phone = rules.pattern(/^\+?[\d\s()-]{8,}$/, 'Write the phone with the code, such as +374 91 204 118')

export const Booking: StoryObj = {
  render: () => ({
    components: kit,
    setup() {
      const visit = ref({ name: '', tel: '', doctor: null as string | null, agree: false })
      const sent = ref(false)
      const busy = ref(false)
      const send = () => {
        busy.value = true
        setTimeout(() => {
          busy.value = false
          sent.value = true
        }, 600)
      }
      return { visit, sent, busy, send, phone: [phone], doctors: [{ value: 'hakobyan', label: 'Dr. Hakobyan' }, { value: 'sargsyan', label: 'Dr. Sargsyan' }] }
    },
    template: `
      <Form :values="visit" :disabled="busy" class="sb-form" @submit="send">
        <Stack gap="md">
          <Field label="Full name" name="name" required><Input v-model="visit.name" autocomplete="name" /></Field>
          <Field label="Phone" name="tel" hint="We call back to confirm the visit" :rules="phone" required><Input v-model="visit.tel" type="tel" autocomplete="tel" /></Field>
          <Field label="Doctor" name="doctor" required><Select v-model="visit.doctor" :options="doctors" placeholder="Pick a doctor" /></Field>
          <Field name="agree" required><Checkbox v-model="visit.agree">I agree to the processing of my data</Checkbox></Field>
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
