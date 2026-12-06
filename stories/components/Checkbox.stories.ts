import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Checkbox } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/Checkbox',
  component: Checkbox,
  args: { label: 'Patient agreed to processing of data', indeterminate: false, invalid: false, disabled: false },
  parameters: docs(`
A yes or no that takes effect when the form is saved, or one item of a list with an array \`v-model\`. A setting that applies at once is a Switch. \`indeterminate\` marks a box over a list where only some items are checked.
`),
  render: args => ({ components: { Checkbox }, setup: () => ({ args, on: ref(false) }), template: '<Checkbox v-bind="args" v-model="on" />' }),
} satisfies Meta<typeof Checkbox>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Group: Story = {
  parameters: note('An array v-model collects the values of the checked boxes; the box above shows all, none or some.'),
  render: () => ({
    components: kit,
    setup() {
      const all = ['SMS', 'Call', 'Email']
      const picked = ref(['SMS'])
      return { all, picked }
    },
    template: `
      <fieldset class="sb-stack-sm" style="border:0; padding:0; margin:0">
        <legend class="sb-caption" style="margin-bottom:.5rem">Remind the patient by</legend>
        <Checkbox :model-value="picked.length === all.length" :indeterminate="picked.length > 0 && picked.length < all.length" label="All channels" @update:model-value="picked = $event ? [...all] : []" />
        <div class="sb-stack-sm" style="padding-inline-start: 1.75rem">
          <Checkbox v-for="c in all" :key="c" v-model="picked" :value="c" :label="c" />
        </div>
      </fieldset>`,
  }),
}

export const States: Story = {
  render: () => ({
    components: kit,
    template: `
      <div class="sb-stack-sm">
        <Checkbox :model-value="true" label="Checked" />
        <Checkbox indeterminate label="Some checked" />
        <Checkbox invalid label="Required and not checked" />
        <Checkbox disabled label="Disabled" />
        <Checkbox disabled :model-value="true" label="Disabled and checked" />
      </div>`,
  }),
}
