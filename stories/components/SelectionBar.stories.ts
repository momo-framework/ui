import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { SelectionBar } from '../../src/index.ts'
import { patients } from '../data.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Data/SelectionBar',
  component: SelectionBar,
  args: { count: 2, clearable: true },
  parameters: docs(`
Actions on the chosen rows of a table. It slides in above the table with the first row and away with the last, so the table moves smoothly instead of jumping.

- Built from the tokens of the table: the same surface, frame, radius and shadow. The accent stays on the selected rows, not on the bar.
- The count is read out by screen readers as it changes.
- Put the actions in the default slot; "Clear selection" is built in and turns off with \`clearable: false\`.
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<SelectionBar v-bind="args"><Button size="sm" variant="soft">Send SMS</Button></SelectionBar>' }),
}

export default meta
type Story = StoryObj

export const Playground: Story = {}

export const WithTable: Story = {
  render: () => ({
    components: kit,
    setup: () => {
      const selection = ref<number[]>([])
      return {
        selection,
        count: computed(() => selection.value.length),
        rows: patients,
        columns: [{ key: 'name', label: 'Patient' }, { key: 'phone', label: 'Phone' }, { key: 'doctor', label: 'Doctor' }],
      }
    },
    template: `
      <div>
        <SelectionBar :count="count" @clear="selection = []">
          <Button size="sm" variant="soft"><template #leading><Icon name="lucide:mail" /></template>Send SMS</Button>
          <Button size="sm" variant="soft" tone="negative"><template #leading><Icon name="lucide:trash-2" /></template>Delete</Button>
        </SelectionBar>
        <DataTable v-model:selection="selection" :rows="rows" :columns="columns" row-key="id" selectable="multiple" label="Patients" />
      </div>`,
  }),
}
