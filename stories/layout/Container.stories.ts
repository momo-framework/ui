import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Container } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta = {
  title: 'Layout/Container',
  component: Container,
  args: { size: 'md', padding: 'lg' },
  argTypes: {
    size: { control: 'select', options: ['xs', 'sm', 'md', 'lg', 'xl', 'xxl', 'prose', 'full'], description: 'Width from the `--m-container-*` tokens. `prose` keeps a line of text readable.' },
    padding: { control: 'select', options: ['none', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl'] },
  },
  parameters: docs('The centred column of a page. The width comes from tokens, the side padding from the space scale, so the content never touches the edge of a phone.'),
  render: args => ({ components: kit, setup: () => ({ args }), template: '<Container v-bind="args"><div class="sb-card">Content of the page</div></Container>' }),
} satisfies Meta<typeof Container>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Article: Story = {
  render: () => ({
    components: kit,
    template: `
      <Container size="prose" as="article">
        <Stack gap="md">
          <h1 style="margin: 0">How we pack your order</h1>
          <p style="margin: 0">Every order is checked twice and packed in recycled paper. A line of text at this width stays between sixty and seventy characters, which is easy to read on any screen.</p>
          <p style="margin: 0">The container keeps the same side padding on a phone and on a desktop.</p>
        </Stack>
      </Container>`,
  }),
}
