import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { Clock, TimePicker } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/Clock and TimePicker',
  component: Clock,
  args: { step: 5 },
  parameters: docs(`
A round dial to pick a time of day. The value is the minute of the day, \`0\` to \`1439\`, so it is stored and compared as a number. The hand is dragged or clicked: first the hour, then the dial turns into minutes. In a 24-hour locale the hours sit on two rings, \`1–12\` outside and \`13–23\`, \`00\` inside; a 12-hour locale gets one ring and AM and PM.

The arrows move the hand, digits type the time (\`9\`, \`3\`, \`0\` is 09:30), Enter goes on, Home and End jump to the edges. \`min\`, \`max\` and \`unavailable\` grey out what cannot be picked, \`step\` is how the minutes snap.

\`TimePicker\` is a field where the time is typed (\`930\`, \`9.30\`, \`2pm\` all work, the arrows step it) with the dial behind a button. A start and an end live on the page \`TimeRangePicker\`.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, time: ref<number | null>(9 * 60 + 30) }),
    template: '<Clock v-bind="args" v-model="time" locale="ru" />',
  }),
} satisfies Meta<typeof Clock>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const dial = within(canvasElement).getByRole('slider')
    await expect(dial).toHaveAttribute('aria-valuetext', '09:30')
    dial.focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(dial).toHaveAttribute('aria-valuetext', '10:30')
    await userEvent.keyboard('{Enter}')
    await expect(dial).toHaveAttribute('aria-label', 'Minutes')
  },
}

export const TwelveHours: Story = {
  parameters: note('In an English locale the dial has one ring of hours and a switch of AM and PM.'),
  render: () => ({
    components: kit,
    setup: () => ({ time: ref<number | null>(14 * 60 + 15) }),
    template: '<Clock v-model="time" locale="en-US" :step="15" />',
  }),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: /Hours/ })).toHaveTextContent('2')
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'AM' }))
    await expect(within(canvasElement).getByRole('slider')).toHaveAttribute('aria-valuetext', '2:15 AM')
  },
}

export const Picker: StoryObj<typeof TimePicker> = {
  parameters: note('A field of a form: the time is typed, stepped with the arrows or picked on the dial behind the button.'),
  render: () => ({
    components: kit,
    setup: () => ({ time: ref<number | null>(null) }),
    template: '<Field label="Reminder at"><TimePicker v-model="time" clearable :step="15" /></Field>',
  }),
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox', { name: /Reminder at/ })
    await userEvent.type(field, '930{Enter}')
    await expect((field as HTMLInputElement).value).toMatch(/^0?9:30/)
    await userEvent.click(within(canvasElement).getByRole('button', { name: /Choose a time/ }))
    await waitFor(async () => expect(await within(document.body).findByRole('slider')).toBeVisible())
  },
}
