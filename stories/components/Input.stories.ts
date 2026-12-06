import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Icon, Input } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Forms/Input',
  component: Input,
  args: { 'type': 'text', 'size': 'md', 'invalid': false, 'disabled': false, 'readonly': false, 'placeholder': 'Ani Petrosyan', 'aria-label': 'Full name' },
  argTypes: {
    type: { control: 'select', options: ['text', 'email', 'tel', 'url', 'password', 'search', 'number', 'date', 'time', 'datetime-local'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  parameters: docs(`
One line of text. Phones, emails, urls and numbers stay left to right on an RTL page. A prefix or an icon goes into \`leading\`, a unit or a button into \`trailing\`. Outlined or filled is a choice of the theme (\`inputVariant\`), not of the field.
`),
  render: args => ({ components: { Input }, setup: () => ({ args, value: ref('') }), template: '<div class="sb-form"><Input v-bind="args" v-model="value" /></div>' }),
}

export default meta
type Story = StoryObj

export const Playground: Story = {}

export const Adornments: Story = {
  render: () => ({
    components: { ...kit, Icon },
    template: `
      <div class="sb-form">
        <Field label="Phone"><Input type="tel" model-value="91 204 118"><template #leading>+374</template></Input></Field>
        <Field label="Search"><Input type="search" placeholder="Name or last digits"><template #leading><Icon name="lucide:search" /></template></Input></Field>
        <Field label="Price"><Input type="number" model-value="12000"><template #trailing>AMD</template></Input></Field>
      </div>`,
  }),
}

export const SizesAndStates: Story = {
  parameters: note('Read-only keeps the text selectable and drops the frame colour; disabled is out of the tab order.'),
  render: () => ({
    components: kit,
    template: `
      <div class="sb-form">
        <Input size="sm" placeholder="Small" aria-label="Small" />
        <Input placeholder="Medium" aria-label="Medium" />
        <Input size="lg" placeholder="Large" aria-label="Large" />
        <Input invalid model-value="91 20" aria-label="Invalid" />
        <Input readonly model-value="pat_01J9ZK4T7Q" aria-label="Read only" />
        <Input disabled model-value="Disabled" aria-label="Disabled" />
      </div>`,
  }),
}
