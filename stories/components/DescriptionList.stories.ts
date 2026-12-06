import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { DescriptionList } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const items = [
  { key: 'name', label: 'Full name', value: 'Ani Petrosyan' },
  { key: 'phone', label: 'Phone', value: '+374 91 204 118', ltr: true },
  { key: 'birth', label: 'Date of birth', value: '14 March 1991' },
  { key: 'email', label: 'Email', value: null },
  { key: 'status', label: 'Status' },
  { key: 'doctor', label: 'Doctor', value: 'Dr. Hakobyan' },
  { key: 'address', label: 'Address', value: '12 Abovyan Street, apt. 4, Yerevan', wide: true },
]

const meta: Meta = {
  title: 'Components/Data/DescriptionList',
  component: DescriptionList,
  args: { columns: 2, layout: 'stacked', items },
  argTypes: { columns: { control: 'inline-radio', options: [1, 2, 3] }, layout: { control: 'inline-radio', options: ['stacked', 'inline'] } },
  parameters: docs(`
The fields of one record to read: the card of a patient, the details of a call. An empty value says **Not set** in the language of the app, instead of a gap that looks like a loading error. A slot \`value-{key}\` takes markup: a badge, a link to call. One column on a phone.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args }),
    template: `
      <div class="sb-card" style="max-width: 44rem">
        <DescriptionList v-bind="args">
          <template #value-phone="{ item }"><a :href="'tel:' + item.value" style="color: var(--m-primary-text)">{{ item.value }}</a></template>
          <template #value-status><Badge tone="positive" dot>Confirmed</Badge></template>
        </DescriptionList>
      </div>`,
  }),
}
export default meta

export const Playground: StoryObj = {}
export const Inline: StoryObj = { args: { layout: 'inline', columns: 1 }, parameters: note('Label next to the value, for a narrow side panel.') }
export const ThreeColumns: StoryObj = { args: { columns: 3 } }
