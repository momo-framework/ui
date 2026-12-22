import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { useToast } from '../../src/index.ts'
import { Motion, motionPresetNames } from '@momo-framework/motion'
import { docs, kit, note } from '../kit.ts'

const presets = motionPresetNames()

const meta = {
  title: 'Foundations/Motion',
  component: Motion,
  args: { preset: 'blur-up', mode: 'out-in' },
  argTypes: { preset: { control: 'select', options: presets }, mode: { control: 'inline-radio', options: ['out-in', 'in-out', 'default'] } },
  parameters: docs('Motion of the kit on GSAP. Overlays play on it by default, `Motion` and `MotionGroup` wrap any content in a preset, `v-reveal` plays when the element scrolls in. Durations and curves come from the `--m-motion-*` tokens of the preset, so every design language moves its own way. With reduced motion in the system everything becomes a short fade.'),
  render: args => ({
    components: kit,
    setup: () => ({ args, run: ref(0) }),
    template: `
      <div class="sb-stack" style="max-width: 24rem">
        <Button variant="outline" tone="neutral" @click="run++">Play again</Button>
        <Motion v-bind="args"><div :key="run" class="sb-card">Patient checked in at 10:42</div></Motion>
      </div>`,
  }),
} satisfies Meta<typeof Motion>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Presets: Story = {
  parameters: note('Every built-in preset. Presets with start and end turn around in RTL. Add your own with `defineMotionPreset()`.'),
  render: () => ({
    components: kit,
    setup: () => ({ presets, run: ref(0) }),
    template: `
      <div class="sb-stack">
        <Button variant="outline" tone="neutral" @click="run++">Play all</Button>
        <div class="sb-grid" style="grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr))">
          <div v-for="name in presets" :key="name" style="overflow: hidden; border-radius: var(--m-radius-surface)">
            <Motion :preset="name" mode="out-in" appear>
              <div :key="run" class="sb-card sb-code" style="text-align: center">{{ name }}</div>
            </Motion>
          </div>
        </div>
      </div>`,
  }),
}

export const Group: Story = {
  parameters: note('`MotionGroup` plays the items that come together one after another.'),
  render: () => ({
    components: kit,
    setup: () => {
      const items = ref([1, 2, 3])
      let next = 4
      return { items, add: () => items.value.push(next++), remove: () => items.value.shift() }
    },
    template: `
      <div class="sb-stack" style="max-width: 24rem">
        <div class="sb-row"><Button @click="add">Add</Button><Button variant="outline" tone="neutral" @click="remove">Remove</Button></div>
        <MotionGroup tag="div" preset="fade-start" class="sb-stack-sm" appear>
          <div v-for="item in items" :key="item" class="sb-card">Appointment {{ item }}</div>
        </MotionGroup>
      </div>`,
  }),
}

export const Overlays: Story = {
  parameters: note('Dialogs, side sheets, menus, popovers, selects, tooltips and toasts on GSAP: popups grow from the side they open to, toasts fold away. Change one kind with `motion: { overlays: { dialog: \'zoom-in\' } }` or turn it off with `false`.'),
  render: () => ({
    components: kit,
    setup: () => ({ dialog: ref(false), sheet: ref(false), toast: useToast(), items: [{ label: 'Edit' }, { label: 'Duplicate' }, { label: 'Archive' }] }),
    template: `
      <div class="sb-row">
        <Button @click="dialog = true">Dialog</Button>
        <Button variant="outline" tone="neutral" @click="sheet = true">Side sheet</Button>
        <Menu :items="items"><template #trigger="{ props }"><Button variant="outline" tone="neutral" v-bind="props">Menu</Button></template></Menu>
        <Tooltip text="Grows from its side"><Button variant="ghost" tone="neutral">Tooltip</Button></Tooltip>
        <Button variant="ghost" tone="neutral" @click="toast.success('Saved')">Toast</Button>
        <Dialog v-model:open="dialog" title="Reschedule">The visit moves to Friday.</Dialog>
        <Dialog v-model:open="sheet" title="Patient" position="end">Card of the patient.</Dialog>
      </div>`,
  }),
}

export const Reveal: Story = {
  parameters: note('`v-reveal` hides the element until it scrolls in. `split: \'words\'` or `\'lines\'` plays the text piece by piece, `children: true` plays the children in turn.'),
  render: () => ({
    components: kit,
    template: `
      <div class="sb-stack" style="max-width: 32rem">
        <h2 v-reveal="{ split: 'words' }" style="margin: 0">Every visit in one place</h2>
        <div v-reveal="{ children: true }" class="sb-stack-sm">
          <div class="sb-card">Calls</div>
          <div class="sb-card">Visits</div>
          <div class="sb-card">Payments</div>
        </div>
      </div>`,
  }),
}
