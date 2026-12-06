import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Popover } from '../../src/index.ts'
import { doctors } from '../data.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Overlays/Popover',
  component: Popover,
  args: { placement: 'bottom-start', title: 'Filter', width: '20rem' },
  argTypes: { placement: { control: 'select', options: ['bottom-start', 'bottom-end', 'bottom', 'top-start', 'top-end', 'top', 'right-start', 'left-start'] } },
  parameters: docs('A small surface next to its trigger with content a person acts on: a quick filter, the details of a call, two fields. Read-only hints belong in a Tooltip, a list of actions in a Menu. The first control inside takes the focus; Escape and a click outside close it.'),
}
export default meta

export const Playground: StoryObj = {
  render: args => ({
    components: kit,
    setup: () => ({ args, doctors, doctor: ref(null), debt: ref(false) }),
    template: `
      <Popover v-bind="args">
        <template #trigger="{ props }"><Button v-bind="props" variant="outline" tone="neutral"><template #leading><Icon name="lucide:funnel" /></template>Filter</Button></template>
        <template #default="{ close }">
          <div class="sb-stack">
            <Field label="Doctor"><Select v-model="doctor" :options="doctors" clearable /></Field>
            <Switch v-model="debt" label="Only with debt" />
            <div class="sb-row" style="justify-content: flex-end"><Button size="sm" variant="ghost" tone="neutral" @click="close">Reset</Button><Button size="sm" @click="close">Apply</Button></div>
          </div>
        </template>
      </Popover>`,
  }),
}

export const CallDetails: StoryObj = {
  render: () => ({
    components: kit,
    template: `
      <Popover title="Call from +374 91 204 118" placement="bottom-start">
        <template #trigger="{ props }"><Button v-bind="props" variant="ghost"><template #leading><Icon name="lucide:phone" /></template>Line 2</Button></template>
        <DescriptionList layout="inline" :columns="1" :items="[{ key: 'who', label: 'Patient', value: 'Ani Petrosyan' }, { key: 'time', label: 'Waiting', value: '0:42' }, { key: 'op', label: 'Operator', value: null }]" />
      </Popover>`,
  }),
}
