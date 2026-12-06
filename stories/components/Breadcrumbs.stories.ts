import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Breadcrumbs } from '../../src/index.ts'
import { docs } from '../kit.ts'

const meta = {
  title: 'Components/Layout/Breadcrumbs',
  component: Breadcrumbs,
  args: { items: [{ label: 'Patients', href: '#patients' }, { label: 'Ani Petrosyan', href: '#patient' }, { label: 'Visit of 6 November' }] },
  parameters: docs('Where a record sits. The last crumb is the page itself: not a link, marked `aria-current="page"`, cut with an ellipsis when long. Separators mirror in RTL.'),
} satisfies Meta<typeof Breadcrumbs>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const LongTrail: Story = {
  args: {
    items: [
      { label: 'Settings', href: '#settings' },
      { label: 'Services and prices', href: '#services' },
      { label: 'Implants', href: '#implants' },
      { label: 'Two-stage implant with a zirconia abutment and a temporary crown for six months' },
    ],
  },
  parameters: { docs: { description: { story: 'A long last crumb is cut with an ellipsis, and the pointer shows its full text in a native title.' } } },
  render: args => ({ components: { Breadcrumbs }, setup: () => ({ args }), template: '<div style="max-width: 32rem"><Breadcrumbs v-bind="args" /></div>' }),
}

export const OneLevel: Story = {
  args: { items: [{ label: 'Patients' }] },
  parameters: { docs: { description: { story: 'A page at the top of the app has a single crumb, which is the page itself.' } } },
}
