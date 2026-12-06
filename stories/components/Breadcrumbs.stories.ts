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
