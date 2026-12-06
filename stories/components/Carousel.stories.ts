import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import type { ConcreteComponent } from 'vue'
import { Carousel } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const doctors = ['Ani Hakobyan', 'Aram Petrosyan', 'Lilit Sargsyan', 'Narek Grigoryan', 'Mariam Davtyan']

const meta: Meta = {
  title: 'Components/Display/Carousel',
  component: Carousel as unknown as ConcreteComponent,
  args: { items: doctors, label: 'Our doctors', perView: 2, loop: false, dots: true },
  parameters: docs(`
A row of cards that scrolls by a whole card: native scrolling with snap points, so a finger, a trackpad and the buttons all work, and the dots follow. Each card is a group named "2 of 5". \`loop\` wraps around at the ends, \`perView\` shows several cards at once. With reduced motion the jump is instant.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, index: ref(0) }),
    template: '<Carousel v-bind="args" v-model:index="index"><template #default="{ item }"><Card :title="item">Therapist</Card></template></Carousel>',
  }),
}

export default meta

export const Playground: StoryObj = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }))
    await expect(canvas.getAllByRole('button', { name: /of/ })[1]).toHaveAttribute('aria-current', 'true')
  },
}

export const OnePerViewLoop: StoryObj = {
  args: { perView: 1, loop: true },
  parameters: { docs: { description: { story: 'One card at a time on a narrow screen, and the buttons wrap from the last card to the first.' } } },
}

export const WithoutDots: StoryObj = {
  args: { perView: 3, dots: false },
  parameters: { docs: { description: { story: 'Three cards at once and no dots: the buttons and the native scroll are enough when the row is short.' } } },
}
