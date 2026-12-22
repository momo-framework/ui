import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ConcreteComponent } from 'vue'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { Select } from '../../src/index.ts'
import { doctors } from '../data.ts'
import { docs, kit, note } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Forms/Select',
  component: Select as unknown as ConcreteComponent,
  args: { multiple: false, searchable: false, clearable: false, size: 'md', invalid: false, disabled: false, placeholder: 'Choose a doctor' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
  parameters: docs(`
One or several values from a known list. From about ten options turn on \`searchable\`; for a list the server searches, use Combobox. Options may carry a \`description\` and a \`group\`.

Keyboard as in the combobox pattern of WAI-ARIA: arrows open and move, Home and End jump, letters find an option, Enter chooses, Escape closes and returns the focus.
`),
}
export default meta

export const Playground: StoryObj = {
  render: args => ({
    components: kit,
    setup: () => ({ args, doctors, value: ref(null) }),
    template: '<div class="sb-form"><Field label="Doctor"><Select v-bind="args" v-model="value" :options="doctors" /></Field></div>',
  }),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox', { name: 'Doctor' })
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    await within(document.body).findByRole('listbox')
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(trigger).toHaveTextContent('Dr. Grigoryan')
    await expect(trigger).toHaveFocus()
  },
}

export const SearchableAndClearable: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ doctors, value: ref('hakobyan') }),
    template: '<div class="sb-form"><Field label="Doctor" hint="Grouped by department"><Select v-model="value" :options="doctors" searchable clearable /></Field></div>',
  }),
}

export const Multiple: StoryObj = {
  parameters: note('The list stays open while a person picks several values; the trigger lists them.'),
  render: () => ({
    components: kit,
    setup: () => ({ doctors, value: ref(['hakobyan', 'martirosyan']) }),
    template: '<div class="sb-form"><Field label="Doctors on duty"><Select v-model="value" :options="doctors" multiple /></Field></div>',
  }),
}

export const Chips: StoryObj = {
  parameters: note('Several values stay in the field as chips in the order picked; the cross or Backspace takes one off.'),
  render: () => ({
    components: kit,
    setup: () => ({ doctors, value: ref(['hakobyan', 'martirosyan']) }),
    template: '<div class="sb-form"><Field label="Doctors on duty"><Select v-model="value" :options="doctors" multiple chips searchable /></Field></div>',
  }),
}

export const States: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ doctors }),
    template: `
      <div class="sb-form">
        <Field label="Small"><Select :options="doctors" size="sm" /></Field>
        <Field label="Invalid" error="Choose a doctor to book the visit"><Select :options="doctors" /></Field>
        <Field label="Disabled" disabled><Select :options="doctors" model-value="hakobyan" /></Field>
      </div>`,
  }),
}

export const LongList: StoryObj = {
  parameters: note('`virtual` draws only the options in view. Arrows, Home, End and the search walk all 5 000 codes, the list scrolls to the active one.'),
  render: () => ({
    components: kit,
    setup: () => ({
      options: Array.from({ length: 5000 }, (_, at) => ({ value: at + 1, label: `Service code ${String(at + 1).padStart(4, '0')}` })),
      value: ref<number | null>(null),
    }),
    template: '<div class="sb-form"><Field label="Service code"><Select v-model="value" :options="options" virtual placeholder="Pick a code" /></Field></div>',
  }),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox')
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{End}')
    const last = await within(document.body).findByRole('option', { name: /5000/ })
    await expect(last).toHaveAttribute('data-active')
    await userEvent.keyboard('{Escape}')
  },
}

export const Records: StoryObj = {
  parameters: note('Records of the app go in as they are: `value-key="code"` and `label-key="name"`. The model is the code, the slot of an option gets the whole record.'),
  render: () => ({
    components: kit,
    setup: () => ({
      countries: [{ code: 'AM', name: 'Armenia', dial: '+374' }, { code: 'GE', name: 'Georgia', dial: '+995' }, { code: 'FR', name: 'France', dial: '+33' }],
      code: ref<string | null>('AM'),
    }),
    template: `
      <div class="sb-form">
        <Field label="Country">
          <Select v-model="code" :options="countries" value-key="code" label-key="name"><template #option="{ option }">{{ option.name }} <span class="sb-code">{{ option.dial }}</span></template></Select>
        </Field>
        <p class="sb-code">code: {{ code }}</p>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('combobox', { name: 'Country' }))
    await userEvent.click(await within(document.body).findByRole('option', { name: /Georgia/ }))
    await expect(canvas.getByText('code: GE')).toBeVisible()
  },
}
