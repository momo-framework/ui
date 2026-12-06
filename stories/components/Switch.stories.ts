import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Switch, tokens } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/Switch',
  component: Switch,
  args: { label: 'Remind by SMS', disabled: false },
  parameters: docs('A setting that applies at once, without a Save button: reminders on, the line available. A choice that waits for the form is a Checkbox. The thumb moves to the end of the line, on the left in RTL.'),
  render: args => ({ components: { Switch }, setup: () => ({ args, on: ref(true) }), template: '<Switch v-bind="args" v-model="on" />' }),
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const States: Story = {
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', selector: '*:not(.m-switch[data-disabled] *)' }] } } },
  render: () => ({
    components: kit,
    template: '<div class="sb-stack-sm"><Switch label="Off" /><Switch :model-value="true" label="On" /><Switch disabled label="Disabled" /><Switch disabled :model-value="true" label="Disabled and on" /></div>',
  }),
}

export const OwnTokens: Story = {
  parameters: note('tokens() overrides the tokens of one instance, as :dt of PrimeVue but as a plain style.'),
  render: () => ({
    components: kit,
    setup: () => ({ amber: tokens('switch', { trackChecked: '{warning.solid}' }) }),
    template: '<div class="sb-row" style="gap:1.5rem"><Switch :model-value="true" label="Default" /><Switch :model-value="true" label="Line busy" :style="amber" /></div>',
  }),
}
