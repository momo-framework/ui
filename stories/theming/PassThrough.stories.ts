import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { kit } from '../kit.ts'

const meta: Meta = { title: 'Theming/Pass-through and unstyled', tags: ['!autodocs'] }
export default meta

export const PassThrough: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ on: ref(false) }),
    template: `
      <div class="sb-stack sb-narrow">
        <Button :pt="{ root: { style: 'letter-spacing: .08em; text-transform: uppercase' }, label: { 'data-test': 'save' } }">Save</Button>
        <Switch v-model="on" label="Highlighted when on" :pt="{ label: ({ state }) => ({ style: state.checked ? 'color: var(--m-primary-text); font-weight: 500' : '' }) }" />
        <p class="sb-code">Every element has data-scope and data-part, its state as data attributes: inspect the switch.</p>
      </div>`,
  }),
}

export const Unstyled: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ on: ref(true), tab: ref('a'), doctor: ref(null) }),
    template: `
      <div class="sb-stack sb-narrow">
        <Button unstyled style="padding: .5rem 1rem; border: 2px dashed currentColor; background: none; font: inherit; cursor: pointer">Plain button</Button>
        <Switch v-model="on" unstyled label="A switch with no styles, still role=switch" />
        <Tabs v-model="tab" unstyled :items="[{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }]" label="Unstyled tabs" />
      </div>`,
  }),
}
