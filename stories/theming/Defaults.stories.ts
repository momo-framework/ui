import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Defaults } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Theming/Defaults',
  component: Defaults,
  parameters: docs(`
Every component takes its props from three places, the nearest wins:

1. the prop itself: \`<Button size="lg">\`;
2. the nearest parent: \`<Defaults :values="{ Button: { size: 'sm' } }">\`, \`ButtonGroup\`, a toolbar of the app;
3. the plugin: \`app.use(MomoUI, { defaults: { Button: { variant: 'outline' } } })\` or \`momoUI.defaults\` in Nuxt.

The kit falls back to its own value only after that. So a dense admin table, a roomy landing page and a compact toolbar keep one look each without a prop on every button.
`),
  render: () => ({
    components: kit,
    template: `
      <Stack gap="lg">
        <Stack direction="row" gap="sm" wrap><Button>Kit</Button><Input aria-label="Kit" placeholder="Kit" style="max-width: 12rem" /></Stack>
        <Defaults :values="{ Button: { size: 'sm', variant: 'outline', tone: 'neutral' }, Input: { size: 'sm' } }">
          <Stack direction="row" gap="sm" wrap>
            <Button>Small outline</Button>
            <Input aria-label="Small" placeholder="Small" style="max-width: 12rem" />
            <Defaults :values="{ Button: { tone: 'negative' } }"><Button>Nested tone</Button></Defaults>
            <Button size="lg" variant="solid" tone="primary">Own props win</Button>
          </Stack>
        </Defaults>
      </Stack>`,
  }),
} satisfies Meta<typeof Defaults>

export default meta

export const ThreeLevels: StoryObj<typeof meta> = { args: { values: {} } }
