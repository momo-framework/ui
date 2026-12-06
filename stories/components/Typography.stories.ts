import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Heading, Link, Text } from '../../src/index.ts'
import { docs } from '../kit.ts'

const meta = {
  title: 'Components/Display/Typography',
  component: Heading,
  parameters: docs('`Heading`, `Text` and `Link` draw text from the type scale and colours of the preset, so a page needs no own font classes. `Heading` keeps the level for the outline apart from the size for the look.'),
  render: () => ({
    components: { Heading, Link, Text },
    template: `
      <div class="sb-stack-sm" style="max-width: 36rem">
        <Heading :level="1">Patients</Heading>
        <Heading :level="2">Visits this week</Heading>
        <Heading :level="3">Monday</Heading>
        <Heading :level="2" size="md">A second level that looks small</Heading>
        <Text>Ani Petrosyan booked a visit to the dentist at 10:30. <Link href="#visit">Open the visit</Link>.</Text>
        <Text size="sm" tone="muted">Updated 5 minutes ago by the front desk.</Text>
        <Text size="sm" tone="positive" weight="medium">Paid, 18 000 AMD</Text>
        <Text size="sm" tone="negative" weight="medium">Overdue by 3 days</Text>
        <Text as="span" mono numeric>INV-2026-000184</Text>
        <Text :truncate="2">A long note that ends after two lines. The clinic asks the patient to come 15 minutes early, to bring the old X-ray and the card of the insurance, and to call if the time does not suit.</Text>
        <Text><Link href="https://example.com">Price list on the clinic site</Link>, <Link href="#help" underline="always" tone="neutral">help</Link>, <Link disabled>archived report</Link>.</Text>
      </div>`,
  }),
} satisfies Meta<typeof Heading>

export default meta
type Story = StoryObj<typeof meta>

export const Overview: Story = {}
