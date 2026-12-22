import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { TimeRangePicker } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Forms/TimeRangePicker',
  component: TimeRangePicker,
  args: { from: 9 * 60, to: 13 * 60, step: 15, disabled: false },
  parameters: docs(`
A start and an end of the day in one control: \`v-model:from\` and \`v-model:to\` in minutes of the day, \`0\` to \`1440\`, or \`null\`. The dial walks from the start to the end and keeps the length when the start moves; a typed start leaves the end where it was, and the length stands next to the times.

- \`update:from\` and \`update:to\` report each end, \`validity\` says whether both texts can be read.
- The end may be 24:00, which is \`1440\`.
- Both ends can be typed: \`930\`, \`9.30\` and \`2pm\` all work.
`),
  render: args => ({
    components: kit,
    setup() {
      const { from: start, to: end, ...rest } = args
      const heard = ref<string[]>([])
      return { rest, from: ref(start), to: ref(end), heard, hear: (name: string, value: unknown) => heard.value.push(`${name} ${String(value)}`) }
    },
    template: `
      <Stack gap="sm">
        <Field label="Away">
          <TimeRangePicker v-bind="rest" v-model:from="from" v-model:to="to" @update:from="hear('update:from', $event)" @update:to="hear('update:to', $event)" @validity="hear('validity', $event)" />
        </Field>
        <p class="sb-code">from: {{ from }}, to: {{ to }}</p>
        <p v-if="heard.length" class="sb-code">{{ heard.join('; ') }}</p>
      </Stack>`,
  }),
} satisfies Meta<typeof TimeRangePicker>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-part="duration"]')).toHaveTextContent('4')
    await userEvent.click(within(canvasElement).getByRole('button', { name: /Choose a time/ }))
    await expect(await within(document.body).findByRole('button', { name: /Start/ })).toHaveAttribute('aria-pressed', 'true')
  },
}

export const Typed: Story = {
  parameters: note('A typed start moves alone: the end stays at 13:00 and the length becomes 3 hours.'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const [start] = canvas.getAllByRole('textbox') as [HTMLElement]
    await userEvent.clear(start)
    await userEvent.type(start, '10{Enter}')
    await expect(canvas.getByText('from: 600, to: 780')).toBeVisible()
  },
}

export const UntilMidnight: Story = {
  args: { from: 18 * 60, to: 1440 },
  parameters: note('A shift until the end of the day: `to` is `1440`, not `0`.'),
}
