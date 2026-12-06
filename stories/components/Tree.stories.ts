import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { Tree } from '../../src/index.ts'
import type { TreeNode } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const departments: TreeNode[] = [
  { id: 'therapy', label: 'Therapy', children: [{ id: 'general', label: 'General practice' }, { id: 'endo', label: 'Endocrinology' }] },
  { id: 'surgery', label: 'Surgery', children: [{ id: 'ortho', label: 'Orthopedics' }, { id: 'neuro', label: 'Neurosurgery', disabled: true }] },
  { id: 'lab', label: 'Laboratory' },
]

const meta = {
  title: 'Components/Data/Tree',
  component: Tree,
  args: { nodes: departments, label: 'Departments' },
  parameters: docs(`
A hierarchy one level at a time: departments, folders, categories. A click on a branch opens or closes it and selects it; \`size\` (\`sm\`, \`md\`, \`lg\`) sets the row height. One Tab stop for the whole tree; the arrows walk it, Right opens a branch, Left closes it or goes to the parent, Enter selects. In a right-to-left page Left and Right swap.
`),
  render: args => ({
    components: kit,
    setup: () => ({ args, selected: ref<string | null>('general'), expanded: ref(['therapy']) }),
    template: '<Tree v-bind="args" v-model:selected="selected" v-model:expanded="expanded" />',
  }),
} satisfies Meta<typeof Tree>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('treeitem', { name: 'Laboratory' }))
    await expect(canvas.getByRole('treeitem', { name: 'Laboratory' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{Home}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}')
    await expect(canvas.getByRole('treeitem', { name: 'Surgery' })).toHaveAttribute('aria-expanded', 'true')
  },
}

export const Sizes: Story = {
  render: args => ({
    components: kit,
    setup: () => ({ args, expanded: ref(['therapy']) }),
    template: '<div class="sb-stack-sm"><Tree v-for="size in [\'sm\', \'md\', \'lg\']" :key="size" v-bind="args" :size="size" v-model:expanded="expanded" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getAllByRole('treeitem', { name: 'Surgery' })[0] as HTMLElement)
    await expect(canvas.getAllByRole('treeitem', { name: 'Surgery' })[0]).toHaveAttribute('aria-expanded', 'true')
  },
}

export const LongTree: Story = {
  parameters: note('`virtual` draws only the rows in view of a tree with 50 folders of 100 files each. The tree needs a height of its own, here 20rem. Arrows, Home, End and the first letter walk every row, the tree scrolls to it.'),
  render: () => ({
    components: kit,
    setup: () => ({
      nodes: Array.from({ length: 50 }, (_, folder): TreeNode => ({
        id: `f${folder}`,
        label: `Folder ${folder + 1}`,
        children: Array.from({ length: 100 }, (_, file) => ({ id: `f${folder}-${file}`, label: `Report ${folder + 1}.${file + 1}` })),
      })),
      expanded: ref(Array.from({ length: 50 }, (_, folder) => `f${folder}`)),
    }),
    template: '<Tree v-model:expanded="expanded" :nodes="nodes" virtual label="Reports" style="block-size: 20rem" />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getAllByRole('treeitem').length).toBeLessThan(60)
    canvas.getAllByRole('treeitem')[0]?.focus()
    await userEvent.keyboard('{End}')
    await expect(await canvas.findByRole('treeitem', { name: 'Report 50.100' })).toHaveFocus()
  },
}
