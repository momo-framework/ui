import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import type { ConcreteComponent } from 'vue'
import { computed, ref } from 'vue'
import { DataTable, defineColumns, useSelection } from '../../src/index.ts'
import type { Sort } from '../../src/index.ts'
import { patients, tone } from '../data.ts'
import type { Patient } from '../data.ts'
import { docs, kit, note } from '../kit.ts'

const columns = [
  { key: 'name', label: 'Patient', sortable: true },
  { key: 'phone', label: 'Phone', width: '11rem' },
  { key: 'doctor', label: 'Doctor', sortable: true },
  { key: 'status', label: 'Status', width: '8rem' },
  { key: 'debt', label: 'Debt, AMD', align: 'end', width: '8rem', sortable: true, format: (r: Patient) => r.debt.toLocaleString('en') },
]

const meta: Meta = {
  title: 'Components/Data/DataTable',
  component: DataTable as unknown as ConcreteComponent,
  args: { selectable: 'none', sorting: 'local', density: 'normal', loading: false, stickyHeader: false, striped: false, clickable: false, label: 'Patients' },
  argTypes: {
    selectable: { control: 'inline-radio', options: ['none', 'single', 'multiple'] },
    density: { control: 'inline-radio', options: ['compact', 'normal', 'relaxed'] },
    sorting: { control: 'inline-radio', options: ['local', 'server'] },
  },
  parameters: docs(`
Records of one kind in rows: patients of a clinic, products of a shop, plans to compare. It suits a reader who looks down a column; for one record at a time take \`List\` or \`Card\`.

- Numbers and sums go right with tabular figures (\`align: 'end'\`), statuses carry a word next to the colour.
- \`sorting: 'server'\` only reports the sort through \`update:sort\` for lists paged by the API.
- \`selectable: 'multiple'\` adds a column of boxes with "select all" that knows when only some rows are chosen.
- A cell slot \`cell-{key}\` takes any markup: a badge, a menu, a link. A click on a control inside a row belongs to the control.
- \`grow\` shares the free room between the columns, \`min\` is the width a column starts from.
- Columns with a \`priority\` leave a narrow frame first; their values open under the row by the chevron at its end.
`),
}
export default meta

export const Playground: StoryObj = {
  render: args => ({
    components: kit,
    setup: () => ({ args, columns, rows: patients, tone, selection: ref<number[]>([]), sort: ref<Sort | null>(null) }),
    template: `
      <div class="sb-stack-sm">
        <DataTable v-bind="args" v-model:selection="selection" v-model:sort="sort" :rows="rows" :columns="columns" row-key="id">
          <template #cell-status="{ row }"><Badge :tone="tone(row.status)" dot>{{ row.status }}</Badge></template>
        </DataTable>
        <p class="sb-code">selection: {{ selection }} · sort: {{ sort }}</p>
      </div>`,
  }),
}

export const SelectionAndActions: StoryObj = {
  parameters: note('`SelectionBar` slides in above the table with the first chosen row and slides away with the last; a menu in a row acts on that row alone.'),
  render: () => ({
    components: kit,
    setup: () => {
      const selection = ref<number[]>([2, 3])
      return {
        rows: patients,
        tone,
        selection,
        count: computed(() => selection.value.length),
        columns: [...columns, { key: 'actions', label: 'Actions', width: '4rem', align: 'end' }],
        items: [{ label: 'Call' }, { label: 'Move visit' }, { label: 'Delete', tone: 'negative', separated: true }],
      }
    },
    template: `
      <div class="sb-stack-sm">
        <SelectionBar :count="count" @clear="selection = []">
          <Button size="sm" variant="soft">Send SMS</Button><Button size="sm" variant="soft" tone="negative">Delete</Button>
        </SelectionBar>
        <DataTable v-model:selection="selection" :rows="rows" :columns="columns" row-key="id" selectable="multiple" label="Patients">
          <template #header-actions><span class="sr-only" style="position:absolute; width:1px; height:1px; overflow:hidden; clip-path: inset(50%)">Actions</span></template>
          <template #cell-status="{ row }"><Badge :tone="tone(row.status)" dot>{{ row.status }}</Badge></template>
          <template #cell-actions="{ row }">
            <Menu :items="items" :label="'Actions for ' + row.name">
              <template #trigger="{ props }"><Button v-bind="props" square size="sm" variant="ghost" tone="neutral" :aria-label="'Actions for ' + row.name"><Icon name="lucide:ellipsis" /></Button></template>
            </Menu>
          </template>
        </DataTable>
      </div>`,
  }),
}

export const LoadingAndEmpty: StoryObj = {
  parameters: note('Skeleton rows while the first page loads, a sentence in the words of the product when there is nothing.'),
  render: () => ({
    components: kit,
    setup: () => ({ columns }),
    template: `
      <div class="sb-stack">
        <DataTable :rows="[]" :columns="columns" row-key="id" loading :loading-rows="3" label="Loading patients" />
        <DataTable :rows="[]" :columns="columns" row-key="id" label="No patients">
          <template #empty><EmptyState title="No patients with debt" description="Patients who owe the clinic show up here." /></template>
        </DataTable>
      </div>`,
  }),
}

export const DensityAndStripes: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ columns, rows: patients.slice(0, 4), tone }),
    template: `
      <div class="sb-stack">
        <DataTable :rows="rows" :columns="columns" row-key="id" density="compact" striped label="Compact" />
        <DataTable :rows="rows" :columns="columns" row-key="id" density="relaxed" clickable label="Relaxed and clickable" />
      </div>`,
  }),
}

export const Narrow: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ columns: columns.map((column, i) => (i === 0 ? column : { ...column, priority: i })), rows: patients.slice(0, 4) }),
    template: `
      <div style="max-width: 26rem">
        <DataTable :rows="rows" :columns="columns" row-key="id" label="Narrow" />
      </div>`,
  }),
}

export const InAPanel: StoryObj = {
  parameters: note('Inside a Panel the table drops its own shadow: a card in a card reads as noise.'),
  render: () => ({
    components: kit,
    setup: () => ({ columns, rows: patients.slice(0, 4), tone }),
    template: `
      <Panel title="Patients" description="Today and tomorrow">
        <template #actions><Button size="sm" variant="soft"><template #leading><Icon name="lucide:plus" /></template>New</Button></template>
        <DataTable :rows="rows" :columns="columns" row-key="id" label="Patients">
          <template #cell-status="{ row }"><Badge :tone="tone(row.status)" dot>{{ row.status }}</Badge></template>
        </DataTable>
      </Panel>`,
  }),
}

export const Reorderable: StoryObj = {
  parameters: note('The handle, the boxes and the chevron of the hidden columns keep their width and their corner, whatever the columns: a data column takes the spare room, and a frame that scrolls sideways keeps them in place.'),
  render: () => ({
    components: kit,
    setup: () => ({
      fixed: [{ key: 'name', label: 'Patient', width: '40%' }, { key: 'status', label: 'Status', width: '8rem' }],
      wide: columns.map((column, i) => ({ ...column, width: column.width ?? '14rem', priority: i > 2 ? i : undefined })),
      rows: patients.slice(0, 4),
    }),
    template: `
      <div class="sb-stack">
        <DataTable :rows="rows" :columns="fixed" row-key="id" reorderable label="Fixed widths" />
        <div style="max-width: 34rem">
          <DataTable :rows="rows" :columns="wide" row-key="id" reorderable selectable="multiple" label="Scrolled" />
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const [fixed, scrolled] = [...canvasElement.querySelectorAll<HTMLElement>('.m-table')] as [HTMLElement, HTMLElement]
    const box = (el: Element) => el.getBoundingClientRect()
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)

    await expect(Math.round(box(fixed.querySelector('tbody [data-part="handle"]')!).width)).toBe(Math.round(2.5 * rem))

    await waitFor(() => expect(scrolled.querySelector('tbody [data-part="expand"]')).not.toBeNull())
    scrolled.scrollLeft = scrolled.scrollWidth
    const frame = box(scrolled)
    const handle = box(scrolled.querySelector('tbody [data-part="handle"]')!)
    const select = box(scrolled.querySelector('tbody [data-part="select"]')!)
    const expand = box(scrolled.querySelector('tbody [data-part="expand"]')!)
    await expect(scrolled.scrollLeft).toBeGreaterThan(0)
    await expect(Math.abs(handle.left - frame.left)).toBeLessThan(2)
    await expect(Math.abs(select.left - handle.right)).toBeLessThan(1)
    await expect(Math.abs(frame.right - expand.right)).toBeLessThan(2)
  },
}

export const TenThousandRows: StoryObj = {
  parameters: note('`virtual` draws the rows in view and 6 more on each side, and keeps the height of the rest: of 10 000 rows the page holds fewer than 60. The table needs a height of its own, here 24rem; screen readers still hear the full count from `aria-rowcount`.'),
  render: () => ({
    components: kit,
    setup() {
      const rows = Array.from({ length: 10_000 }, (_, id) => ({ id: id + 1, name: `Patient ${id + 1}`, phone: `+374 91 ${String(100000 + id).slice(0, 3)} ${String(id).padStart(3, '0')}`, visits: (id * 7) % 23 }))
      const selected = ref<number[]>([])
      return { rows, selected }
    },
    template: `
      <DataTable
        v-model:selection="selected"
        :rows="rows"
        :columns="[{ key: 'id', label: 'No.', width: '6rem', align: 'end' }, { key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' }, { key: 'visits', label: 'Visits', align: 'end', width: '7rem' }]"
        row-key="id"
        selectable="multiple"
        sticky-header
        virtual
        label="All patients"
        style="height: 24rem"
      />`,
  }),
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector<HTMLElement>('.m-table')!
    await waitFor(() => expect(canvasElement.querySelectorAll('tbody tr[data-part="row"]').length).toBeLessThan(60))
    table.scrollTop = table.scrollHeight
    await waitFor(() => expect(canvasElement.querySelector('tbody tr[aria-rowindex="10001"]')).not.toBeNull())
  },
}

const products = [
  { id: 'kettle', name: 'Kettle Alpina 1.7 l', price: 18900, stock: 14, rating: 4.6, power: '2,200 W', warranty: '24 months', cordless: true },
  { id: 'kettle-glass', name: 'Glass kettle Tefal 1.5 l', price: 27500, stock: 3, rating: 4.8, power: '2,400 W', warranty: '24 months', cordless: true },
  { id: 'samovar', name: 'Electric samovar 3 l', price: 46000, stock: 0, rating: 4.1, power: '1,800 W', warranty: '12 months', cordless: false },
]

const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'AMD', maximumFractionDigits: 0 })

export const Catalog: StoryObj = {
  parameters: note('A catalogue of a shop: the price and the stock are sorted as numbers, the button of a product out of stock says why it is off.'),
  render: () => ({
    components: kit,
    setup: () => ({
      products,
      sort: ref<Sort | null>({ key: 'price', direction: 'asc' }),
      columns: [
        { key: 'name', label: 'Product', sortable: true },
        { key: 'rating', label: 'Rating', align: 'end', width: '7rem', sortable: true },
        { key: 'price', label: 'Price', align: 'end', width: '9rem', sortable: true, format: (row: typeof products[number]) => money.format(row.price) },
        { key: 'stock', label: 'In stock', align: 'end', width: '8rem', sortable: true },
        { key: 'buy', label: 'Order', align: 'end', width: '10rem' },
      ],
    }),
    template: `
      <DataTable v-model:sort="sort" :rows="products" :columns="columns" row-key="id" label="Kettles">
        <template #cell-buy="{ row }"><Button size="sm" variant="soft" :disabled="row.stock === 0" :aria-label="(row.stock ? 'Add to the cart: ' : 'Sold out: ') + row.name">{{ row.stock ? 'Add to the cart' : 'Sold out' }}</Button></template>
      </DataTable>`,
  }),
}

export const Comparison: StoryObj = {
  parameters: note('Three products side by side: a row is a property, a column is a product. The first column stays in place while the frame scrolls.'),
  render: () => ({
    components: kit,
    setup: () => ({
      columns: [{ key: 'property', label: 'Property', width: '9rem' }, ...products.map(({ id, name }) => ({ key: id, label: name, min: '10rem' }))],
      rows: [
        { property: 'Price', of: (product: typeof products[number]) => money.format(product.price) },
        { property: 'Power', of: (product: typeof products[number]) => product.power },
        { property: 'Warranty', of: (product: typeof products[number]) => product.warranty },
        { property: 'Cordless', of: (product: typeof products[number]) => (product.cordless ? 'Yes' : 'No') },
      ].map(({ property, of }) => ({ property, ...Object.fromEntries(products.map(product => [product.id, of(product)])) })),
    }),
    template: '<DataTable :rows="rows" :columns="columns" row-key="property" label="Comparison of kettles" />',
  }),
}

export const WholeResult: StoryObj = {
  parameters: note('Pages come from the server, here 5 rows of 40. "Select all 40" chooses the whole result; a row unchecked after that is an exception and stays one on the next pages. `useSelection` counts and builds what goes to the server.'),
  render: () => ({
    components: kit,
    setup() {
      const page = ref(1)
      const rows = computed(() => Array.from({ length: 5 }, (_, at) => ({ id: (page.value - 1) * 5 + at + 1, name: `Order ${(page.value - 1) * 5 + at + 1}` })))
      return { page, rows, columns: defineColumns<{ id: number, name: string }>([{ key: 'name', label: 'Order' }]), ...useSelection<number>(40) }
    },
    template: `
      <div class="sb-stack-sm">
        <SelectionBar :count="count" :total="40" @all="chooseAll" @clear="clear" />
        <DataTable v-model:selection="selection" v-model:except="except" :rows="rows" :columns="columns" row-key="id" selectable="multiple" label="Orders" />
        <Pagination v-model:page="page" :total="40" :per-page="5" />
        <p class="sb-code">{{ request }}</p>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getAllByRole('checkbox')[1]!)
    await userEvent.click(await canvas.findByRole('button', { name: 'Select all 40' }))
    await userEvent.click(canvas.getAllByRole('checkbox')[2]!)
    await userEvent.click(canvas.getByRole('button', { name: /^2|page 2/i }))
    await expect(canvas.getByText('Selected: 39')).toBeVisible()
    await expect(canvas.getByText('{ "except": [ 2 ] }')).toBeVisible()
  },
}

export const RowsOfDifferentHeight: StoryObj = {
  parameters: note('Virtual rows with notes of one line and of ten. Each drawn row is measured and remembered by its key, so the end of the list is really the end and nothing jumps on the way back.'),
  render: () => ({
    components: kit,
    setup: () => ({
      rows: Array.from({ length: 2_000 }, (_, id) => ({ id: id + 1, note: Array.from({ length: 1 + ((id * 7) % 10) }, (_, line) => `Line ${line + 1} of the note ${id + 1}.`).join(' ') })),
      columns: [{ key: 'id', label: 'No.', width: '6rem', align: 'end' }, { key: 'note', label: 'Note' }],
    }),
    template: `
      <DataTable :rows="rows" :columns="columns" row-key="id" virtual sticky-header label="Notes" style="height: 24rem">
        <template #cell-note="{ row }"><span style="display: block; max-width: 14rem; white-space: normal">{{ row.note }}</span></template>
      </DataTable>`,
  }),
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector<HTMLElement>('.m-table')!
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    const rowAt = (index: number) => canvasElement.querySelector<HTMLElement>(`tbody tr[aria-rowindex="${index}"]`)
    const settled = async () => {
      for (let at = 0; at < 4; at++) {
        await frame()
      }
    }
    await settled()
    table.scrollTop = table.scrollHeight
    await waitFor(() => expect(rowAt(2001)).not.toBeNull())
    await settled()
    await expect(Math.abs(rowAt(2001)!.getBoundingClientRect().bottom - table.getBoundingClientRect().bottom)).toBeLessThan(3)
    for (let step = 0; step < 12; step++) {
      const box = table.getBoundingClientRect()
      const seen = [...canvasElement.querySelectorAll<HTMLElement>('tbody tr[data-part="row"]')].find(row => row.getBoundingClientRect().top > box.top + 60)!
      const [index, top] = [Number(seen.getAttribute('aria-rowindex')), seen.getBoundingClientRect().top]
      table.scrollTop -= 90
      await settled()
      await expect(Math.abs(rowAt(index)!.getBoundingClientRect().top - top - 90)).toBeLessThan(2)
    }
    table.scrollTop = 0
    await settled()
  },
}
