import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { Tree } from '../../src/index.ts'
import type { TreeNode } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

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
