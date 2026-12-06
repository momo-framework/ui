import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Foundations/Geometry',
  parameters: docs(`
Every control on a row has the same height at the same \`size\`: button, field, select, number, segments, code cells, toggle. The height comes from \`--m-control-height-sm|md|lg\` of the preset and its density, never from padding. This story measures the real boxes in the browser and fails the build when one of them drifts by a pixel.
`),
}
export default meta

const sizes = ['sm', 'md', 'lg'] as const

export const OneHeight: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ sizes, options: [{ value: 'a', label: 'List' }, { value: 'b', label: 'Board' }] }),
    template: `
      <Stack gap="lg">
        <Stack v-for="size in sizes" :key="size" direction="row" align="center" gap="sm" :data-row="size" wrap>
          <Button :size="size">Save</Button>
          <ToggleButton :size="size">Pin</ToggleButton>
          <Input :size="size" aria-label="Name" style="width: 9rem" />
          <Select :size="size" :options="options" aria-label="View" style="width: 9rem" />
          <NumberInput :size="size" :model-value="1" aria-label="Count" style="width: 8rem" />
          <SegmentedControl :size="size" :options="options" model-value="a" label="Mode" />
          <PinInput :size="size" :length="2" label="Code" />
        </Stack>
      </Stack>`,
  }),
  play: async ({ canvasElement }) => {
    for (const size of sizes) {
      const row = canvasElement.querySelector(`[data-row="${size}"]`) as HTMLElement
      const boxes = [
        ...row.querySelectorAll<HTMLElement>(':scope > .m-button, :scope > .m-input, :scope > .m-number-input, :scope > .m-segmented, .m-select > [data-part="trigger"], .m-pin-input > [data-part="cell"]'),
      ]
      const heights = new Set(boxes.map(box => Math.round(box.getBoundingClientRect().height)))
      await expect(boxes.length, size).toBeGreaterThanOrEqual(8)
      await expect([...heights], size).toHaveLength(1)
    }
  },
}
