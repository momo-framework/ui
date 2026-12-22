import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { docs, kit } from '../kit.ts'

const goods = [
  { name: 'Linen shirt', colour: 'white', size: 'M', price: 19_000 },
  { name: 'Denim shirt', colour: 'blue', size: 'L', price: 24_000 },
  { name: 'Oxford shirt', colour: 'blue', size: 'M', price: 21_000 },
  { name: 'Flannel shirt', colour: 'green', size: 'S', price: 17_500 },
  { name: 'Silk shirt', colour: 'white', size: 'S', price: 48_000 },
  { name: 'Work shirt', colour: 'green', size: 'L', price: 15_000 },
]
const kinds = { colour: ['white', 'blue', 'green'], size: ['S', 'M', 'L'] }
type Kind = keyof typeof kinds

const WIDE = 640

function useFilters(query: string) {
  const start = new URLSearchParams(query)
  const chosen = ref<Record<Kind, string[]>>({ colour: start.getAll('colour'), size: start.getAll('size') })
  const link = computed(() => {
    const parts = new URLSearchParams()
    ;(Object.keys(kinds) as Kind[]).forEach(kind => chosen.value[kind].forEach(value => parts.append(kind, value)))
    return `/shirts${parts.size ? `?${parts}` : ''}`
  })
  const found = computed(() => goods.filter(item => (Object.keys(kinds) as Kind[]).every(kind => chosen.value[kind].length === 0 || chosen.value[kind].includes(item[kind]))))
  return { chosen, link, found }
}

const meta: Meta = {
  title: 'Layout/Catalog filters',
  parameters: docs(`
Filters of a catalogue: a column next to the goods while there is room, a side \`Dialog\` behind a button when there is not. Both draw the same state, so a change of the width keeps the choice, and the focus goes back to the same box.

The choice lives in the link of the page: a copied link opens the same goods.
`),
}

export default meta

export const Playground: StoryObj = {
  render: () => ({
    components: kit,
    setup() {
      const frame = ref<HTMLElement>()
      const wide = ref(true)
      const open = ref(false)
      const narrow = ref(false)
      const state = useFilters('?colour=blue')
      let watcher: ResizeObserver | undefined

      onMounted(() => {
        watcher = new ResizeObserver(([entry]) => {
          wide.value = (entry as ResizeObserverEntry).contentRect.width >= WIDE
        })
        watcher.observe(frame.value as HTMLElement)
      })
      onBeforeUnmount(() => watcher?.disconnect())

      const boxOf = (key: string) => document.querySelector<HTMLElement>(`[data-filter="${key}"] input`)
      watch(wide, async (now) => {
        const key = document.activeElement?.closest<HTMLElement>('[data-filter]')?.dataset.filter
        open.value = !now && key !== undefined
        await nextTick()
        if (key) {
          setTimeout(() => boxOf(key)?.focus())
        }
      }, { flush: 'pre' })

      return { ...state, frame, wide, open, narrow, kinds, words: { colour: 'Colour', size: 'Size' } }
    },
    template: `
      <Stack gap="md">
        <Button size="sm" variant="soft" tone="neutral" @click="narrow = !narrow">Change the width</Button>
        <div ref="frame" :style="{ maxWidth: narrow ? '20rem' : 'none' }">
          <Grid :columns="wide ? '12rem minmax(0, 1fr)' : 1" gap="lg">
            <Button v-if="!wide" variant="outline" tone="neutral" @click="open = true">Filters: {{ chosen.colour.length + chosen.size.length }}</Button>
            <component :is="wide ? 'div' : 'Dialog'" v-bind="wide ? {} : { open, title: 'Filters', position: 'end', 'onUpdate:open': value => open = value }">
              <Stack gap="lg">
                <Stack v-for="(values, kind) in kinds" :key="kind" as="fieldset" gap="xs" style="margin: 0; padding: 0; border: 0">
                  <Text as="legend" weight="strong">{{ words[kind] }}</Text>
                  <span v-for="value in values" :key="value" :data-filter="kind + '-' + value"><Checkbox v-model="chosen[kind]" :value="value">{{ value }}</Checkbox></span>
                </Stack>
              </Stack>
            </component>
            <Stack gap="md">
              <Text tone="muted" size="sm" aria-live="polite">Found: {{ found.length }}</Text>
              <Grid min="11rem" gap="md">
                <Card v-for="item in found" :key="item.name" :title="item.name" :description="item.colour + ', ' + item.size" :level="2" padding="md">{{ item.price.toLocaleString('en') }} AMD</Card>
              </Grid>
              <p class="sb-code">{{ link }}</p>
            </Stack>
          </Grid>
        </div>
      </Stack>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const page = within(document.body)
    await expect(canvas.getByText('Found: 2')).toBeVisible()
    const large = canvas.getByRole('checkbox', { name: 'L' })
    await userEvent.click(large)
    await expect(canvas.getByText('/shirts?colour=blue&size=L')).toBeVisible()
    await expect(large).toHaveFocus()

    canvasElement.style.maxWidth = '22rem'
    const dialog = await page.findByRole('dialog', { name: 'Filters' })
    await waitFor(() => expect(within(dialog).getByRole('checkbox', { name: 'L' })).toHaveFocus())
    await expect(within(dialog).getByRole('checkbox', { name: 'L' })).toBeChecked()
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'blue' }))
    await waitFor(() => expect(within(dialog).getByRole('checkbox', { name: 'blue' })).not.toBeChecked())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull())
    await expect(canvas.getByRole('button', { name: 'Filters: 1' })).toBeVisible()

    canvasElement.style.maxWidth = ''
    await waitFor(() => expect(canvas.getByRole('checkbox', { name: 'L' })).toBeChecked())
    await expect(canvas.getByText('/shirts?size=L')).toBeVisible()
  },
}
