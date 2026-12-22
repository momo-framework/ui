import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { Button, Icon } from '../../src/index.ts'
import { sizes, tones, variants } from '../data.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Actions/Button',
  component: Button,
  args: { variant: 'solid', tone: 'primary', size: 'md', loading: false, disabled: false, square: false, block: false },
  argTypes: {
    variant: { control: 'inline-radio', options: variants, description: 'Weight of the action. One solid button per screen area: the main action.' },
    tone: { control: 'select', options: tones, description: 'negative for an action that deletes or cannot be undone.' },
    size: { control: 'inline-radio', options: sizes },
  },
  parameters: docs(`
The action a person takes. Write the label as a verb with its object: **Book a visit**, **Transfer call**, not *OK* or *Submit*.

- **solid**: the main action of a screen area, one per area.
- **soft** and **outline**: secondary actions next to it.
- **ghost**: actions in toolbars, table rows and headers, where many sit side by side.
- **link**: an action inside text.

\`loading\` keeps the width, shows a spinner and blocks clicks until the action ends, so a slow network never books a visit twice. A button with only an icon is \`square\` and needs \`aria-label\`.
`),
  render: args => ({ components: { Button }, setup: () => ({ args }), template: '<Button v-bind="args">Book a visit</Button>' }),
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

const clicked = fn()

export const Playground: Story = {
  render: args => ({ components: { Button }, setup: () => ({ args, clicked }), template: '<Button v-bind="args" @click="clicked">Book a visit</Button>' }),
  play: async ({ canvasElement }) => {
    clicked.mockClear()
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Book a visit' }))
    await expect(clicked).toHaveBeenCalledOnce()
  },
}

export const Variants: Story = {
  parameters: note('Every variant in every tone. Hover and press show the state layer of Material or the shade of the other presets.'),
  render: () => ({
    components: { Button },
    setup: () => ({ variants, tones }),
    template: `
      <div class="sb-matrix">
        <span />
        <span v-for="t in tones" :key="t" class="sb-caption">{{ t }}</span>
        <template v-for="v in variants" :key="v">
          <span class="sb-caption">{{ v }}</span>
          <span v-for="t in tones" :key="t"><Button :variant="v" :tone="t">{{ v === 'link' ? 'Open card' : 'Save' }}</Button></span>
        </template>
      </div>`,
  }),
}

export const Sizes: Story = {
  render: () => ({
    components: { Button },
    template: '<div class="sb-row"><Button size="sm">Small</Button><Button>Medium</Button><Button size="lg">Large</Button></div>',
  }),
}

export const WithIcons: Story = {
  parameters: note('Icons go into the leading and trailing slots and take 1.125 em. An icon-only button is square and named by aria-label.'),
  render: () => ({
    components: { Button, Icon },
    template: `
      <div class="sb-row">
        <Button><template #leading><Icon name="lucide:plus" /></template>New patient</Button>
        <Button variant="outline" tone="neutral"><template #leading><Icon name="lucide:phone" /></template>Call</Button>
        <Button variant="soft">Next<template #trailing><Icon name="lucide:chevron-right" /></template></Button>
        <Button square variant="ghost" tone="neutral" aria-label="Edit"><Icon name="lucide:pencil" /></Button>
        <Button square variant="outline" tone="negative" aria-label="Delete"><Icon name="lucide:trash-2" /></Button>
        <Button square size="sm" variant="ghost" tone="neutral" aria-label="More actions"><Icon name="lucide:ellipsis" /></Button>
      </div>`,
  }),
}

export const States: Story = {
  parameters: note('A loading button keeps its width and announces aria-busy; a disabled link gets aria-disabled and swallows the click.'),
  render: () => ({
    components: { Button },
    setup() {
      const busy = ref(false)
      const save = () => {
        busy.value = true
        setTimeout(() => (busy.value = false), 1500)
      }
      return { busy, save }
    },
    template: `
      <div class="sb-row">
        <Button :loading="busy" @click="save">{{ busy ? 'Saving' : 'Save, then wait' }}</Button>
        <Button loading variant="outline" tone="neutral">Loading</Button>
        <Button disabled>Disabled</Button>
        <Button disabled variant="outline" tone="neutral">Disabled</Button>
        <Button as="a" href="#" disabled>Disabled link</Button>
      </div>`,
  }),
}

export const Block: Story = {
  render: () => ({
    components: { Button },
    template: '<div style="max-width: 20rem" class="sb-stack-sm"><Button block>Sign in</Button><Button block variant="outline" tone="neutral">Use a passkey</Button></div>',
  }),
}

export const AsLink: Story = {
  parameters: note('as renders another element: a, RouterLink, NuxtLink. A link gets no type and no disabled attribute.'),
  render: () => ({ components: kit, template: '<div class="sb-row"><Button as="a" href="#patients" variant="soft">Open the list</Button><Button as="a" href="#help" variant="link">How booking works</Button></div>' }),
}

export const IconsFromProps: Story = {
  parameters: note('`icon` and `trailing-icon` take a name or a component. Without a text the button is square and needs `aria-label`.'),
  render: () => ({
    components: { Button },
    template: `
      <div class="sb-row">
        <Button icon="lucide:plus">New patient</Button>
        <Button variant="soft" trailing-icon="lucide:chevron-right">Next</Button>
        <Button icon="lucide:pencil" variant="ghost" tone="neutral" aria-label="Edit" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole('button', { name: 'Edit' }).getBoundingClientRect()
    await expect(Math.abs(box.width - box.height)).toBeLessThan(1)
  },
}
