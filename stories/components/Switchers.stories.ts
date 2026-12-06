import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { ThemeSwitcher } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Actions/Switchers',
  component: ThemeSwitcher,
  args: { variant: 'button', size: 'md', animated: true },
  argTypes: { variant: { control: 'inline-radio', options: ['button', 'menu', 'segmented'] }, size: { control: 'inline-radio', options: ['sm', 'md'] } },
  parameters: docs(`
The three controls of an app header.

- **ThemeSwitcher**: \`button\` flips light and dark in one click and shows where the click leads; \`menu\` and \`segmented\` also offer *as in the system*. The new scheme opens as a circle from the control through the View Transitions API, and changes at once under reduced motion.
- **LocaleSwitcher**: the words of the kit, \`<html lang>\` and the direction of the page; it emits the code for the i18n of the app. A language with \`dir: 'rtl'\` added by \`registerMessages()\` or by vue-i18n mirrors the page.
- **FullscreenButton**: the page or one element full screen, hidden where the browser cannot do it.
`),
} satisfies Meta<typeof ThemeSwitcher>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const ThemeVariants: Story = {
  parameters: note('Button, menu and segmented. All three share one state: change one and watch the others.'),
  render: () => ({ components: kit, template: '<div class="sb-row" style="gap: var(--m-space-lg)"><ThemeSwitcher /><ThemeSwitcher variant="menu" /><ThemeSwitcher variant="segmented" /></div>' }),
}

export const Language: Story = {
  parameters: note('The trigger shows the code, the name or a globe. The menu marks the language on screen and opens on it.'),
  render: () => ({ components: kit, template: '<div class="sb-row" style="gap: var(--m-space-lg)"><LocaleSwitcher /><LocaleSwitcher display="name" /><LocaleSwitcher display="icon" /></div>' }),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getAllByRole('button', { name: /Language|Լեզու|Язык/ })[0]!
    await userEvent.click(trigger)
    const menu = await within(document.body).findByRole('menu')
    await waitFor(() => expect(menu).toBeVisible())
    await expect(within(menu).getAllByRole('menuitemradio').length).toBeGreaterThanOrEqual(3)
    await userEvent.keyboard('{Escape}')
  },
}

export const Fullscreen: Story = {
  parameters: note('The whole page, or one element through `target`: a board, a call window.'),
  render: () => ({
    components: kit,
    setup: () => ({ board: ref<HTMLElement | null>(null) }),
    template: `
      <div class="sb-row" style="gap: var(--m-space-lg); align-items: flex-start">
        <FullscreenButton />
        <div ref="board" class="sb-card" style="width: 20rem">
          <div class="sb-row" style="justify-content: space-between"><strong>Board</strong><FullscreenButton :target="board" size="sm" /></div>
          <Skeleton :lines="3" />
        </div>
      </div>`,
  }),
}

export const InAHeader: Story = {
  parameters: note('Together at the end of a header, in the `actions` slot of AppShell.'),
  render: () => ({ components: kit, template: '<div class="sb-card sb-row" style="justify-content: flex-end; gap: var(--m-space-xs)"><ThemeSwitcher /><LocaleSwitcher display="icon" /><FullscreenButton /><Avatar name="Lilit Sargsyan" size="sm" /></div>' }),
}
