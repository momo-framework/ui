import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { ButtonGroup } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Actions/ButtonGroup',
  component: ButtonGroup,
  args: { size: 'md', variant: 'outline', tone: 'neutral', orientation: 'horizontal', attached: true, label: 'Text style' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] }, variant: { control: 'inline-radio', options: ['solid', 'soft', 'outline', 'ghost'] }, orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  parameters: docs(`
Buttons that belong together. The group gives its \`size\`, \`variant\` and \`tone\` to every \`Button\` and \`ToggleButton\` inside, so a toolbar can never mix sizes. \`attached\` joins them into one shape, without it they keep a small gap.

\`ToggleButton\` is a button that stays pressed (\`aria-pressed\`): bold in an editor, a filter, "show map".
`),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<ButtonGroup v-bind="args"><Button>Day</Button><Button>Week</Button><Button>Month</Button></ButtonGroup>' }),
} satisfies Meta<typeof ButtonGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Toggles: Story = {
  render: () => ({
    components: kit,
    setup: () => ({ bold: ref(false), italic: ref(true), map: ref(false) }),
    template: `
      <Stack direction="row" gap="lg" align="center" wrap>
        <ButtonGroup label="Text style" size="sm">
          <ToggleButton v-model:pressed="bold">Bold</ToggleButton>
          <ToggleButton v-model:pressed="italic">Italic</ToggleButton>
        </ButtonGroup>
        <ToggleButton v-model:pressed="map" tone="primary">Show on map</ToggleButton>
      </Stack>`,
  }),
  play: async ({ canvasElement }) => {
    const bold = within(canvasElement).getByRole('button', { name: 'Bold' })
    await userEvent.click(bold)
    await expect(bold).toHaveAttribute('aria-pressed', 'true')
  },
}

export const Sizes: Story = {
  render: () => ({
    components: kit,
    template: `
      <Stack gap="md">
        <ButtonGroup v-for="size in ['sm', 'md', 'lg']" :key="size" :size="size" variant="outline" tone="neutral" :label="size"><Button>Cut</Button><Button>Copy</Button><Button>Paste</Button></ButtonGroup>
        <ButtonGroup :attached="false" variant="soft" label="Loose"><Button>One</Button><Button>Two</Button></ButtonGroup>
        <ButtonGroup orientation="vertical" variant="outline" tone="neutral" label="Vertical"><Button>Top</Button><Button>Middle</Button><Button>Bottom</Button></ButtonGroup>
      </Stack>`,
  }),
}

export const WithTooltips: Story = {
  render: () => ({
    components: kit,
    template: `
      <ButtonGroup label="Day" variant="outline" tone="neutral">
        <Tooltip text="Previous day"><Button square aria-label="Previous"><Icon name="lucide:chevron-left" /></Button></Tooltip>
        <Button>Today</Button>
        <Tooltip text="Next day"><Button square aria-label="Next"><Icon name="lucide:chevron-right" /></Button></Tooltip>
      </ButtonGroup>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const previous = getComputedStyle(canvas.getByRole('button', { name: 'Previous' }))
    const today = getComputedStyle(canvas.getByRole('button', { name: 'Today' }))
    const next = getComputedStyle(canvas.getByRole('button', { name: 'Next' }))
    await expect(previous.borderStartEndRadius).toBe('0px')
    await expect(today.borderStartStartRadius).toBe('0px')
    await expect(today.borderStartEndRadius).toBe('0px')
    await expect(next.borderStartStartRadius).toBe('0px')
    await expect(next.borderEndEndRadius).not.toBe('0px')
  },
}

export const FromAList: Story = {
  parameters: note('The same list in an attached group: it takes the width of the line, and the last button opens the rest.'),
  render: () => ({
    components: kit,
    setup: () => ({ items: ['Copy', 'Paste', 'Duplicate', 'Move to a folder', 'Download'].map(label => ({ label })) }),
    template: '<div style="max-width: 20rem"><ButtonGroup label="File" variant="outline" tone="neutral" size="sm"><Actions :items="items" /></ButtonGroup></div>',
  }),
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'File' })
    const more = await within(group).findByRole('button', { name: 'More actions' })
    await expect(more.getBoundingClientRect().right).toBeLessThanOrEqual(group.getBoundingClientRect().right + 1)
    await expect(getComputedStyle(more).borderStartStartRadius).toBe('0px')
  },
}
