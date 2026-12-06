import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ConcreteComponent } from 'vue'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { Accordion } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const faq = [
  { value: 'ship', title: 'How long does delivery take?', content: 'Two to four working days in the country, a week abroad.' },
  { value: 'return', title: 'Can I return an item?', content: 'Within 30 days, in the original packaging.' },
  { value: 'pay', title: 'Which cards do you take?', content: 'Visa, Mastercard and local cards.' },
  { value: 'gift', title: 'Gift wrapping', content: 'Coming soon.', disabled: true },
]

const meta: Meta = {
  title: 'Components/Disclosure/Accordion',
  component: Accordion as unknown as ConcreteComponent,
  args: { multiple: false, variant: 'contained' },
  argTypes: { variant: { control: 'inline-radio', options: ['contained', 'separated', 'plain'] } },
  parameters: docs(`
Sections that open one at a time, or several with \`multiple\`: questions and answers, settings by group, filters of a catalogue. Each header is a button inside a heading (\`level\`), tied to its region; arrows, Home and End move between headers as in the WAI-ARIA pattern.

\`Collapsible\` is one such section on its own, with \`v-model:open\`. The height animates with the motion tokens, closed content is \`inert\`.
`),
}
export default meta

export const Playground: StoryObj = {
  render: args => ({ components: kit, setup: () => ({ args, faq, open: ref('ship') }), template: '<div class="sb-narrow"><Accordion v-model="open" v-bind="args" :items="faq" /></div>' }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const second = canvas.getByRole('button', { name: 'Can I return an item?' })
    await userEvent.click(second)
    await expect(second).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{ArrowUp}')
    await expect(canvas.getByRole('button', { name: 'How long does delivery take?' })).toHaveFocus()
  },
}

export const Variants: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ faq: faq.slice(0, 3), many: ref(['ship', 'pay']) }),
    template: `
      <Grid min="18rem" gap="xl">
        <Stack gap="xs"><span class="sb-caption">separated, multiple</span><Accordion v-model="many" variant="separated" multiple :items="faq" /></Stack>
        <Stack gap="xs"><span class="sb-caption">plain</span><Accordion variant="plain" :items="faq" /></Stack>
      </Grid>`,
  }),
}

export const Collapsible: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ open: ref(false) }),
    template: `
      <div class="sb-narrow">
        <Collapsible v-model:open="open" title="Advanced settings" :level="2">
          <Stack gap="md">
            <Field label="Webhook URL"><Input type="url" /></Field>
            <Switch>Send test events</Switch>
          </Stack>
        </Collapsible>
      </div>`,
  }),
}
