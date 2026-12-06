import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Slider } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Components/Forms/Slider',
  component: Slider,
  args: { modelValue: 40, min: 0, max: 100, step: 1, showValue: true, disabled: false, label: 'Volume' },
  parameters: docs(`
A value on a range where the exact number matters less than the position: volume, a price ceiling, a radius of search. It is a native range input, so the keyboard, touch and screen readers work as in the system. For an exact number use \`NumberInput\`. \`marks\` label points of the track; \`format\` writes the value and its spoken text.
`),
  render: args => ({ components: kit, setup: () => ({ args, value: ref(40) }), template: '<div class="sb-narrow"><Slider v-model="value" v-bind="args" /></div>' }),
} satisfies Meta<typeof Slider>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const PriceAndMarks: Story = {
  render: () => ({
    components: kit,
    setup: () => ({ price: ref(120), radius: ref(5) }),
    template: `
      <Stack gap="xl" class="sb-narrow">
        <Field label="Maximum price"><Slider v-model="price" :max="500" :step="10" show-value :format="{ style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }" /></Field>
        <Field label="Search radius, km"><Slider v-model="radius" :min="1" :max="25" :marks="[1, 5, 10, 25]" /></Field>
        <Slider :model-value="30" label="Disabled" disabled />
      </Stack>`,
  }),
}
