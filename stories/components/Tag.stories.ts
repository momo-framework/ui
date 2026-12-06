import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Tag } from '../../src/index.ts'
import { tones } from '../data.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Feedback/Tag',
  component: Tag,
  args: { tone: 'neutral', size: 'md', removable: true, disabled: false },
  argTypes: { tone: { control: 'select', options: tones }, size: { control: 'inline-radio', options: ['sm', 'md'] } },
  parameters: docs('A value a person put on a record and can take off: a label of a lead, an applied filter, an allergy. The cross is named after the tag ("Remove Penicillin"), so a list of crosses is not a list of "Remove".'),
  render: args => ({ components: { Tag }, setup: () => ({ args }), template: '<Tag v-bind="args">Penicillin</Tag>' }),
} satisfies Meta<typeof Tag>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Filters: Story = {
  parameters: note('Applied filters over a list: each one goes away with its cross.'),
  render: () => ({
    components: kit,
    setup: () => ({ filters: ref(['Dr. Hakobyan', 'With debt', 'This week']) }),
    template: `
      <div class="sb-row">
        <Tag v-for="f in filters" :key="f" removable tone="primary" @remove="filters = filters.filter(x => x !== f)">{{ f }}</Tag>
        <Button v-if="filters.length" size="sm" variant="link" @click="filters = []">Reset</Button>
        <span v-else class="sb-caption">No filters</span>
      </div>`,
  }),
}

export const Tones: Story = {
  render: () => ({
    components: { Tag },
    setup: () => ({ tones }),
    template: '<div class="sb-stack-sm"><div class="sb-row"><Tag v-for="t in tones" :key="t" :tone="t">{{ t }}</Tag></div><div class="sb-row"><Tag v-for="t in tones" :key="t" :tone="t" size="sm" removable>{{ t }}</Tag></div></div>',
  }),
}
