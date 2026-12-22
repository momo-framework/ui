import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { docs, kit, note } from '../kit.ts'

const chapters = [
  { id: 'choose', title: 'How to choose the size', text: ['Measure a shirt that fits you well and compare it with the table of the product. The width is taken between the seams under the sleeves.', 'If you are between two sizes, take the larger one: linen gets about two percent smaller after the first wash.'] },
  { id: 'order', title: 'How the order is packed', text: ['Every order is checked twice and packed in recycled paper. A gift card goes into its own envelope, and the price stays off the receipt inside.'] },
  { id: 'delivery', title: 'Delivery', text: ['A courier brings the parcel in Yerevan the next day. Other cities take two or three days.', 'The courier waits ten minutes, so you can try the shirt on.'] },
  { id: 'returns', title: 'Returns', text: ['You have fourteen days to send the parcel back. The money returns to the same card within five days.'] },
]

function useContents(ids: string[]) {
  const active = ref(ids[0])
  const page = ref<HTMLElement>()
  let watcher: IntersectionObserver | undefined

  onMounted(() => {
    const inView = new Set<string>()
    watcher = new IntersectionObserver((entries) => {
      entries.forEach(entry => (entry.isIntersecting ? inView.add(entry.target.id) : inView.delete(entry.target.id)))
      active.value = ids.find(id => inView.has(id)) ?? active.value
    }, { root: page.value, rootMargin: '0px 0px -50% 0px' })
    ids.forEach(id => watcher?.observe(page.value?.querySelector(`#${id}`) as Element))
  })
  onBeforeUnmount(() => watcher?.disconnect())

  return { active, page }
}

const meta: Meta = {
  title: 'Layout/Article',
  parameters: docs('A page of an article: `Container` holds the line at a readable width, `Grid` puts the contents next to the text, `Heading`, `Text` and `Link` draw the rest. No styles of its own.'),
}

export default meta

export const Page: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ chapters }),
    template: `
      <Container size="prose" as="article">
        <Stack gap="lg">
          <Stack gap="xs">
            <Heading :level="1">How we pack and deliver a shirt</Heading>
            <Text tone="muted" size="sm">9 November 2026, 4 minutes to read</Text>
          </Stack>
          <Text size="lg">Everything between the button "Order" and the doorbell, in four short chapters.</Text>
          <Stack v-for="chapter in chapters" :key="chapter.id" as="section" gap="sm">
            <Heading :level="2">{{ chapter.title }}</Heading>
            <Text v-for="paragraph in chapter.text" :key="paragraph">{{ paragraph }}</Text>
          </Stack>
          <Text>Something is missing? <Link href="#write">Write to us</Link>, we answer within a day.</Text>
        </Stack>
      </Container>`,
  }),
}

export const WithContents: StoryObj = {
  parameters: note('The list of chapters marks the one on the screen with `aria-current` and jumps to a chapter by its anchor. The logic is 15 lines around `IntersectionObserver`; copy `useContents` from the source of the story.'),
  render: () => ({
    components: kit,
    setup: () => ({ chapters, ...useContents(chapters.map(({ id }) => id)) }),
    template: `
      <div ref="page" data-testid="page" tabindex="0" role="region" aria-label="Article" style="position: relative; max-height: 22rem; overflow-y: auto">
        <Split aside-width="12rem" content-min="16rem" sticky gap="xl">
          <template #aside>
            <Stack as="nav" gap="xs" aria-label="Chapters">
              <Link v-for="chapter in chapters" :key="chapter.id" :href="'#' + chapter.id" :aria-current="active === chapter.id ? 'location' : undefined" :tone="active === chapter.id ? 'primary' : 'neutral'">{{ chapter.title }}</Link>
            </Stack>
          </template>
          <Stack as="article" gap="xl">
            <Stack v-for="chapter in chapters" :id="chapter.id" :key="chapter.id" as="section" gap="sm" style="min-height: 14rem">
              <Heading :level="2">{{ chapter.title }}</Heading>
              <Text v-for="paragraph in chapter.text" :key="paragraph">{{ paragraph }}</Text>
            </Stack>
          </Stack>
        </Split>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const contents = within(canvas.getByRole('navigation', { name: 'Chapters' }))
    await waitFor(() => expect(contents.getByRole('link', { name: 'How to choose the size' })).toHaveAttribute('aria-current', 'location'))
    const page = canvas.getByTestId('page')
    page.scrollTop = canvasElement.querySelector<HTMLElement>('#delivery')!.offsetTop
    await waitFor(() => expect(contents.getByRole('link', { name: 'Delivery' })).toHaveAttribute('aria-current', 'location'))
    page.scrollTop = 0
    await waitFor(() => expect(contents.getByRole('link', { name: 'How to choose the size' })).toHaveAttribute('aria-current', 'location'))
    await userEvent.click(canvasElement)
  },
}
