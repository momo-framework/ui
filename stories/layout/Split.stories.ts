import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Split } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Layout/Split',
  component: Split,
  args: { side: 'start', gap: 'lg', sticky: false },
  argTypes: { side: { control: 'inline-radio', options: ['start', 'end'] }, gap: { control: 'select', options: ['sm', 'md', 'lg', 'xl'] } },
  parameters: docs(`
A narrow aside next to the main content: filters next to a catalogue, a summary next to a form, a table of contents next to an article. When the main part would get narrower than \`contentMin\` (half the row by default), the aside moves above it. No media query, so it also works inside a dialog or a side panel.
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<Split v-bind="args"><template #aside><div class="sb-card">Filters</div></template><div class="sb-card">Catalogue</div></Split>' }),
} satisfies Meta<typeof Split>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const CheckoutSummary: Story = {
  render: () => ({
    components: kit,
    template: `
      <Split side="end" aside-width="18rem">
        <Panel title="Delivery" :level="2">
          <Stack gap="md">
            <Field label="Full name"><Input autocomplete="name" /></Field>
            <Field label="Address"><Input autocomplete="street-address" /></Field>
          </Stack>
        </Panel>
        <template #aside>
          <Card title="Summary" :level="2" variant="filled">
            <DescriptionList :items="[{ key: 'items', label: 'Items', value: 3 }, { key: 'total', label: 'Total', value: '86 €' }]" />
            <template #footer><Button block>Pay 86 €</Button></template>
          </Card>
        </template>
      </Split>`,
  }),
}
