import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ConcreteComponent } from 'vue'
import { ref } from 'vue'
import { RadioGroup } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const kinds = [
  { value: 'first', label: 'First visit', description: '45 minutes, the doctor gets the card in advance' },
  { value: 'repeat', label: 'Repeat visit', description: '20 minutes' },
  { value: 'online', label: 'Online consultation', description: 'Not available for this doctor', disabled: true },
]

const meta: Meta = {
  title: 'Components/Forms/RadioGroup',
  component: RadioGroup as unknown as ConcreteComponent,
  args: { orientation: 'vertical', invalid: false, disabled: false },
  argTypes: { orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] } },
  parameters: docs(`
One choice of a few, all visible at once: up to five options, each with an optional description. For more options, or when space is short, use Select. Native radios: arrows move the choice, the form gets the value.
`),
}
export default meta

export const Playground: StoryObj = {
  render: args => ({
    components: kit,
    setup: () => ({ args, kinds, value: ref('first') }),
    template: '<div class="sb-form"><Field label="Kind of visit"><RadioGroup v-bind="args" v-model="value" :options="kinds" /></Field></div>',
  }),
}

export const Horizontal: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ value: ref('am') }),
    template: '<Field label="Time of day"><RadioGroup v-model="value" orientation="horizontal" :options="[{ value: \'am\', label: \'Morning\' }, { value: \'pm\', label: \'Afternoon\' }, { value: \'ev\', label: \'Evening\' }]" /></Field>',
  }),
}

export const Invalid: StoryObj = {
  parameters: note('The error of the Field is read with the group.'),
  render: () => ({
    components: kit,
    setup: () => ({ kinds, value: ref(null) }),
    template: '<div class="sb-form"><Field label="Kind of visit" error="Choose the kind of visit" required><RadioGroup v-model="value" :options="kinds" /></Field></div>',
  }),
}
