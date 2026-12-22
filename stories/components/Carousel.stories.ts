import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref, watch } from 'vue'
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

export const ProductGallery: StoryObj = {
  parameters: { docs: { description: { story: 'Photos of a product: a row of thumbnails, a large view in a `Dialog` with a caption, the arrows of the keyboard, and the next photo loaded ahead. After closing, the focus is on the thumbnail of the photo seen last.' } } },
  render: () => ({
    components: kit,
    setup() {
      const photo = (hue: number, name: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="hsl(${hue} 40% 82%)"/><circle cx="80" cy="60" r="${26 + name.length}" fill="hsl(${hue} 45% 45%)"/></svg>`)}`
      const photos = ['Front', 'Back', 'Collar', 'Fabric'].map((name, at) => ({ name, caption: `${name} of the linen shirt`, src: photo(30 + at * 80, name) }))
      const index = ref(0)
      const open = ref(false)
      const loaded = ref<string[]>([])
      const thumbs = ref<HTMLElement>()
      watch([open, index], ([shown, at]) => {
        const next = photos[at + 1]
        if (shown && next && !loaded.value.includes(next.name)) {
          loaded.value.push(next.name)
          new Image().src = next.src
        }
      })
      const show = (at: number) => {
        index.value = at
        open.value = true
      }
      const step = (event: KeyboardEvent) => {
        const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key] ?? 0
        if (by !== 0) {
          event.preventDefault()
          index.value = Math.min(photos.length - 1, Math.max(0, index.value + by))
        }
      }
      const closed = () => setTimeout(() => thumbs.value?.querySelectorAll<HTMLElement>('button')[index.value]?.focus())
      return { photos, index, open, loaded, thumbs, show, step, closed }
    },
    template: `
      <Stack gap="md">
        <div ref="thumbs">
          <Grid min="6rem" gap="sm" style="max-width: 30rem">
            <button v-for="(item, at) in photos" :key="item.name" type="button" class="sb-thumb" :aria-label="'Open: ' + item.caption" @click="show(at)">
              <AspectRatio :ratio="4 / 3"><img :src="item.src" alt="" /></AspectRatio>
            </button>
          </Grid>
        </div>
        <p class="sb-code">loaded ahead: {{ loaded.join(', ') || 'none' }}</p>
        <Dialog v-model:open="open" title="Linen shirt" size="lg" @update:open="!$event && closed()">
          <Stack gap="sm" @keydown="step">
            <Carousel v-model:index="index" :items="photos" label="Photos of the shirt">
              <template #default="{ item }"><AspectRatio :ratio="4 / 3"><img :src="item.src" :alt="item.caption" /></AspectRatio></template>
            </Carousel>
            <Text tone="muted" aria-live="polite">{{ photos[index].caption }}, {{ index + 1 }} of {{ photos.length }}</Text>
          </Stack>
        </Dialog>
      </Stack>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Open: Back of the linen shirt' }))
    const dialog = await within(document.body).findByRole('dialog', { name: 'Linen shirt' })
    await expect(within(dialog).getByText('Back of the linen shirt, 2 of 4')).toBeInTheDocument()
    await waitFor(() => expect(canvas.getByText('loaded ahead: Collar')).toBeInTheDocument())
    within(dialog).getByRole('region', { name: 'Photos of the shirt' }).querySelector<HTMLElement>('[tabindex="0"]')!.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(within(dialog).getByText('Collar of the linen shirt, 3 of 4')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Open: Collar of the linen shirt' })).toHaveFocus())
  },
}
