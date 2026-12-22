import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { Form, useSubmit } from '../../src/index.ts'
import type { FormProblem } from '../../src/index.ts'
import { rules } from '../../src/rules.ts'
import { docs, kit, note } from '../kit.ts'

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

export const WrongEntries: StoryObj = {
  parameters: note('A date that does not exist, a share written with a percent sign and a score that must be given. A wrong text never reaches the model: the form names every problem, then sends the values the fields show.'),
  render: () => ({
    components: kit,
    setup() {
      const visit = ref({ date: '2026-11-10' as string | null, discount: 0.15 as number | null, score: 0 })
      const heard = ref<string[]>([])
      return {
        visit,
        heard,
        send: () => heard.value.push('submit'),
        refuse: (problems: FormProblem[]) => heard.value.push(`invalid: ${problems.map(({ name }) => name).join(', ')}`),
        clear: () => {
          heard.value.push('reset')
          visit.value = { date: '2026-11-10', discount: 0.15, score: 0 }
        },
      }
    },
    template: `
      <Form :values="visit" class="sb-form" @submit="send" @invalid="refuse" @reset="clear">
        <Stack gap="md">
          <Field label="Date of the visit" name="date" required><DatePicker v-model="visit.date" /></Field>
          <Field label="Discount" name="discount" required><NumberInput v-model="visit.discount" :format="{ style: 'percent' }" :min="0" :max="1" :step="0.05" /></Field>
          <Field label="How was the visit?" name="score" required><Rating v-model="visit.score" /></Field>
          <Stack direction="row" gap="sm">
            <Button type="submit">Save</Button>
            <Button type="reset" variant="ghost" tone="neutral">Reset</Button>
          </Stack>
          <p class="sb-code" data-testid="model">{{ visit }}</p>
          <p class="sb-code" data-testid="heard">{{ heard.join('; ') || 'no events' }}</p>
        </Stack>
      </Form>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const model = () => JSON.parse(canvas.getByTestId('model').textContent) as unknown
    const heard = canvas.getByTestId('heard')
    const date = canvas.getByRole('textbox', { name: /Date of the visit/ })
    const discount = canvas.getByRole('spinbutton', { name: /Discount/ })
    const write = async (field: HTMLElement, text: string) => {
      await userEvent.clear(field)
      await userEvent.type(field, text)
      await userEvent.tab()
    }

    await write(date, '02/31/2026')
    await write(discount, 'a third')
    await expect(model()).toEqual({ date: '2026-11-10', discount: 0.15, score: 0 })
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(heard).toHaveTextContent('invalid: date, discount, score')
    await expect(date).toHaveFocus()
    await expect(date).toHaveAttribute('aria-invalid', 'true')

    await write(date, '12/11/2026')
    await write(discount, '20%')
    await userEvent.click(canvas.getByRole('radio', { name: '4 of 5' }))
    await expect(model()).toEqual({ date: '2026-12-11', discount: 0.2, score: 4 })
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(heard).toHaveTextContent('invalid: date, discount, score; submit')

    await write(date, 'tomorrow')
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }))
    await waitFor(() => expect(date).toHaveValue('11/10/2026'))
    await expect(date).not.toHaveAttribute('aria-invalid', 'true')
    await expect(model()).toEqual({ date: '2026-11-10', discount: 0.15, score: 0 })
    await expect(canvasElement.querySelectorAll('.m-rating [data-filled]')).toHaveLength(0)
    await expect(heard).toHaveTextContent(/submit; reset$/)
  },
}

export const BoundFields: StoryObj = {
  parameters: note('`field(\'email\')` of the form gives a `Field` its name, its value and the way to write it, and the slot of the field gives the control its `v-model`. The name is written once. `useSubmit` waits, ignores a second press and offers to try again after a failure.'),
  render: () => ({
    components: kit,
    setup() {
      const visit = ref({ email: '', visits: 1 as number | null })
      const calls = ref(0)
      const { pending, message, submit, retry } = useSubmit(async () => {
        calls.value++
        await new Promise(resolve => setTimeout(resolve, 60))
        if (calls.value === 1) {
          throw new Error('offline')
        }
      })
      return { visit, calls, pending, message, submit, retry }
    },
    template: `
      <Form v-model:values="visit" :disabled="pending" class="sb-form" @submit="submit()">
        <template #default="{ field }">
          <Stack gap="md">
            <Field v-bind="field('email')" label="Email" required><template #default="{ control }"><Input v-bind="control" type="email" /></template></Field>
            <Field v-bind="field('visits')" label="Visits" required><template #default="{ control }"><NumberInput v-bind="control" :min="1" /></template></Field>
            <Alert v-if="message" tone="negative" :title="message"><Button size="sm" variant="soft" tone="negative" @click="retry">Try again</Button></Alert>
            <Button type="submit" :loading="pending">Book</Button>
            <p class="sb-code">{{ visit }}, sent: {{ calls }}</p>
          </Stack>
        </template>
      </Form>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByRole('textbox', { name: /Email/ }), 'ani@example.am')
    await userEvent.dblClick(canvas.getByRole('button', { name: 'Book' }))
    await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(canvas.getByText(/"email": "ani@example.am", "visits": 1 \}, sent: 2/)).toBeVisible())
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Book' })).toBeEnabled())
    await expect(canvas.queryByText('Could not send. Try again.')).toBeNull()
  },
}
