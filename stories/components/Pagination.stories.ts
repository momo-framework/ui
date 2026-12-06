import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { Pagination } from '../../src/index.ts'
import { docs } from '../kit.ts'

const meta = {
  title: 'Components/Data/Pagination',
  component: Pagination,
  args: { total: 132, pageSize: 20, siblings: 1 },
  parameters: docs('Pages of a long list with the range in words ("21-40 of 132"). The first and the last page and the neighbours of the current one stay visible. Arrows mirror in RTL.'),
  render: args => ({ components: { Pagination }, setup: () => ({ args, page: ref(2) }), template: '<Pagination v-bind="args" v-model:page="page" />' }),
} satisfies Meta<typeof Pagination>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const ManyPages: Story = { args: { total: 2400 } }
export const OnePage: Story = { args: { total: 7 } }
