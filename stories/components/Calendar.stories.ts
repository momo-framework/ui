import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { Calendar, DatePicker, DateRangePicker } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/Calendar and DatePicker',
  component: Calendar,
  args: { firstDay: 1, min: '2026-11-03', max: '2027-02-28' },
  parameters: docs(`
A month as a grid of days. Dates are plain \`YYYY-MM-DD\` strings, so a birth date never moves a day with the time zone. The arrows walk days and weeks, Page Up and Page Down the months (with Shift the years), Home and End the week. \`min\`, \`max\` and \`unavailable\` grey out what cannot be picked. Month and weekday names come from the language of the kit through \`Intl\`.

The week starts on the day of the locale (Monday in Armenian and Russian, Sunday in American English) unless \`first-day\` says otherwise.

\`DatePicker\` is a field where the date is typed in the order of the language, with the same calendar behind a button. The calendar opens on the chosen day.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, date: ref('2026-11-10'), weekend: (date: string) => [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay()) }),
    template: '<Calendar v-bind="args" v-model="date" :unavailable="weekend" />',
  }),
} satisfies Meta<typeof Calendar>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const day = canvasElement.querySelector<HTMLElement>('[data-date="2026-11-11"]')!
    await userEvent.click(day)
    await expect(day).toHaveAttribute('data-selected')
    await userEvent.keyboard('{PageDown}')
    await expect(within(canvasElement).getByRole('heading')).toHaveTextContent('December')
  },
}

export const Picker: StoryObj<typeof DatePicker> = {
  parameters: note('A field of a form: the date is typed in the order of the language, or picked in the calendar behind the button.'),
  render: () => ({
    components: kit,
    setup: () => ({ date: ref<string | null>(null) }),
    template: '<Field label="Date of the visit"><DatePicker v-model="date" clearable min="2026-11-01" /></Field>',
  }),
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox', { name: /Date of the visit/ })
    await userEvent.type(field, '12/11/2026{Enter}')
    await expect(field).toHaveValue('12/11/2026')
    await userEvent.click(within(canvasElement).getByRole('button', { name: /Choose a date/ }))
    await waitFor(async () => expect(await within(document.body).findByRole('grid')).toBeVisible())
  },
}

export const BirthDate: StoryObj<typeof DatePicker> = {
  parameters: note('A birth date starts at the years: a decade is two clicks away, not a hundred pages of months.'),
  render: () => ({
    components: kit,
    setup: () => ({ date: ref<string | null>(null) }),
    template: '<Field label="Birth date"><DatePicker v-model="date" start-view="years" min="1900-01-01" max="2026-11-14" /></Field>',
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /Choose a date/ }))
    const years = await within(document.body).findByRole('group', { name: /Choose a year/ })
    await waitFor(() => expect(years).toBeVisible())
  },
}

export const WeekStart: Story = {
  parameters: note('Without `first-day` the first column is the first day of the week of the locale.'),
  render: () => ({
    components: kit,
    setup: () => ({ date: ref('2026-11-10') }),
    template: `
      <Grid min="18rem" gap="xl">
        <Stack gap="xs"><span class="sb-caption">en-US</span><Calendar v-model="date" locale="en-US" label="Calendar en-US" /></Stack>
        <Stack gap="xs"><span class="sb-caption">hy</span><Calendar v-model="date" locale="hy" label="Calendar hy" /></Stack>
      </Grid>`,
  }),
  play: async ({ canvasElement }) => {
    const [us, hy] = [...canvasElement.querySelectorAll('table')].map(table => table.querySelector('th')!)
    await expect(us).toHaveAttribute('abbr', 'Sunday')
    await expect(hy).not.toHaveAttribute('abbr', 'Sunday')
  },
}

export const DateRange: StoryObj<typeof DateRangePicker> = {
  parameters: note('`DateRangePicker` holds a start and an end date: the first click in the calendar sets the start, the second sets the end and closes. Until then the days up to the pointer are lit. Both ends can be typed.'),
  render: () => ({
    components: kit,
    setup: () => ({ from: ref<string | null>('2026-11-09'), to: ref<string | null>('2026-11-13') }),
    template: '<Field label="Vacation" hint="Up to 28 days a year"><DateRangePicker v-model:from="from" v-model:to="to" clearable min="2026-01-01" max="2027-12-31" /></Field>',
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /Choose dates/ }))
    const grid = await within(document.body).findByRole('grid')
    await waitFor(() => expect(grid).toBeVisible())
    await expect(grid).toHaveAttribute('aria-multiselectable', 'true')
    await expect(grid.querySelector('[data-date="2026-11-11"]')).toHaveAttribute('data-in-range')
    await userEvent.keyboard('{Escape}')
  },
}
