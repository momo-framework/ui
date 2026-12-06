import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { AspectRatio } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Layout/AspectRatio',
  component: AspectRatio,
  args: { ratio: 16 / 9 },
  parameters: docs('A box that keeps its proportions while its width changes, for photos, video and maps. An image inside covers it without stretching, and the page does not jump while the image loads.'),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<div style="max-width: 24rem"><AspectRatio v-bind="args" style="background: var(--m-surface-sunken); border-radius: var(--m-radius-surface)" /></div>' }),
} satisfies Meta<typeof AspectRatio>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Ratios: Story = {
  render: () => ({
    components: kit,
    template: `
      <Grid min="10rem">
        <Stack v-for="[name, ratio] in [['1:1', 1], ['4:3', 4 / 3], ['16:9', 16 / 9], ['3:4', 3 / 4]]" :key="name" gap="xs">
          <AspectRatio :ratio="ratio" style="background: var(--m-primary-subtle); border-radius: var(--m-radius-control)" />
          <span class="sb-caption">{{ name }}</span>
        </Stack>
      </Grid>`,
  }),
}
