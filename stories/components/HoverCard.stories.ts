import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { HoverCard } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Overlays/HoverCard',
  component: HoverCard,
  parameters: docs(`
More about a link or a name while the pointer rests on it or the focus is on it: the patient behind a name in a table, the author of a message.

It opens after 600 ms and closes 300 ms after the pointer leaves the link and the card, so the pointer can move into the card. A touch does not open it, and it stays while the focus is in it, wherever the pointer goes. Escape closes it until the next hover or focus. The content is mounted only while the card is open, so hundreds of cards on a page cost nothing at rest. The text of an open card describes the link for screen readers, and anything in the card has another way to reach it.
`),
}
export default meta

export const Playground: StoryObj = {
  render: () => ({
    components: kit,
    template: `
      <p>Next visit: <HoverCard>
        <Link href="#ani">Ani Petrosyan</Link>
        <template #content>
          <Stack gap="sm" style="inline-size: 16rem">
            <Stack direction="row" gap="sm" align="center"><Avatar name="Ani Petrosyan" /><Stack gap="none"><Text weight="strong">Ani Petrosyan</Text><Text size="sm" tone="muted">Patient since 2019</Text></Stack></Stack>
            <Text size="sm">Last visit on 12 October, cleaning. Allergic to penicillin.</Text>
          </Stack>
        </template>
      </HoverCard>, Tuesday at 10:30.</p>`,
  }),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: 'Ani Petrosyan' })
    await userEvent.hover(link)
    const card = () => document.querySelector<HTMLElement>('[data-scope="hover-card"][data-part="content"]')
    await waitFor(() => expect(card()).toBeVisible(), { timeout: 2000 })
    await expect(link).toHaveAccessibleDescription(/Allergic to penicillin/)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(card()).toBeNull())
  },
}
