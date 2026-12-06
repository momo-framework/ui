import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ConcreteComponent } from 'vue'
import { ref } from 'vue'
import { Tabs } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Data/Tabs',
  component: Tabs as unknown as ConcreteComponent,
  parameters: docs('Views of one record or one list under a shared header: All, Waiting, With debt. Counts tell what waits behind a tab. Arrows move between tabs, the panel follows.'),
}
export default meta

export const Playground: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ tab: ref('all'), items: [{ value: 'all', label: 'All', count: 132 }, { value: 'waiting', label: 'Waiting', count: 4 }, { value: 'debt', label: 'With debt' }, { value: 'archive', label: 'Archive', disabled: true }] }),
    template: `
      <Tabs v-model="tab" :items="items" label="Patients">
        <template #default="{ value }"><p style="margin:0">Patients: {{ value }}</p></template>
      </Tabs>`,
  }),
}

export const WithoutPanel: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ tab: ref('calls'), items: [{ value: 'card', label: 'Card' }, { value: 'visits', label: 'Visits', count: 12 }, { value: 'calls', label: 'Calls', count: 3 }, { value: 'files', label: 'Files' }] }),
    template: '<Tabs v-model="tab" :items="items" label="Patient" />',
  }),
}
