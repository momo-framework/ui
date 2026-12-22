import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { DateRangePicker } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/DateRangePicker',
  component: DateRangePicker,
  args: { from: '2026-11-09', to: '2026-11-13', min: '2026-01-01', max: '2027-12-31', clearable: true, disabled: false },
  parameters: docs(`
A start and an end date in one control: \`v-model:from\` and \`v-model:to\`, both \`YYYY-MM-DD\` or \`null\`. The first click in the calendar sets the start, the second sets the end and closes; until then the days up to the pointer are lit. Both ends can be typed.

- \`update:from\` and \`update:to\` come one after the other, \`pick\` gives the pair once both ends are chosen in the calendar.
- An end before the start stays in the field with the reason, and \`validity\` says \`false\`.
- \`min\`, \`max\` and \`unavailable\` limit both ends.
`),
  render: args => ({
    components: kit,
    setup() {
      const { from: start, to: end, ...rest } = args
      const heard = ref<string[]>([])
      return { rest, from: ref(start), to: ref(end), heard, hear: (name: string, value: unknown) => heard.value.push(`${name} ${JSON.stringify(value)}`) }
    },
    template: `
      <Stack gap="sm">
        <Field label="Vacation" hint="Up to 28 days a year">
          <DateRangePicker v-bind="rest" v-model:from="from" v-model:to="to" @update:from="hear('update:from', $event)" @update:to="hear('update:to', $event)" @pick="hear('pick', $event)" @validity="hear('validity', $event)" />
        </Field>
        <p class="sb-code">from: {{ from }}, to: {{ to }}</p>
        <p v-if="heard.length" class="sb-code">{{ heard.join('; ') }}</p>
      </Stack>`,
  }),
} satisfies Meta<typeof DateRangePicker>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Choose dates/ }))
    const grid = await within(document.body).findByRole('grid')
    await waitFor(() => expect(grid).toBeVisible())
    await expect(grid).toHaveAttribute('aria-multiselectable', 'true')
    await expect(grid.querySelector('[data-date="2026-11-11"]')).toHaveAttribute('data-in-range')
    await userEvent.keyboard('{Escape}')
  },
}

export const Picked: Story = {
  parameters: note('Two clicks: the start, then the end. `pick` comes once, with both.'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Choose dates/ }))
    const grid = await within(document.body).findByRole('grid')
    await waitFor(() => expect(grid).toBeVisible())
    await userEvent.click(grid.querySelector('[data-date="2026-11-17"]') as HTMLElement)
    await userEvent.click(grid.querySelector('[data-date="2026-11-20"]') as HTMLElement)
    await expect(canvas.getByText('from: 2026-11-17, to: 2026-11-20')).toBeVisible()
    await expect(canvas.getByText(/pick \{"from":"2026-11-17","to":"2026-11-20"\}/)).toBeVisible()
  },
}

export const Reversed: Story = {
  args: { to: '2026-11-02' },
  parameters: note('The end stands before the start: the field says so and keeps both dates to be corrected.'),
}

export const OneObject: Story = {
  parameters: note('`v-model:range` keeps both ends together: `{ from, to }`, or `null` when nothing is chosen. It changes once per choice, a clear gives one `null`.'),
  render: () => ({
    components: kit,
    setup() {
      const range = ref<{ from: string | null, to: string | null } | null>({ from: '2026-11-09', to: '2026-11-13' })
      const heard = ref(0)
      return { range, heard }
    },
    template: `
      <Stack gap="sm">
        <Field label="Report period"><DateRangePicker v-model:range="range" clearable @update:range="heard++" /></Field>
        <p class="sb-code">range: {{ range ?? 'null' }}, changes: {{ heard }}</p>
      </Stack>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }))
    await expect(canvas.getByText('range: null, changes: 1')).toBeVisible()
  },
}
