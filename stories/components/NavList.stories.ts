import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { NavList } from '../../src/index.ts'
import { docs } from '../kit.ts'
import { icon, nav } from '../nav.ts'

const meta = {
  title: 'Components/Layout/NavList',
  component: NavList,
  args: { items: nav, title: '' },
  parameters: docs('The links of the sidebar. With vue-router or Nuxt an item with `to` uses RouterLink and knows when it is active; without a router `active` is set by the app. A badge counts what waits: missed calls, new leads. In a collapsed AppShell only icons stay and the label moves into a tooltip and aria-label.'),
  render: args => ({ components: { NavList }, setup: () => ({ args }), template: '<div class="sb-card" style="max-width: 16rem; padding: .5rem"><NavList v-bind="args" /></div>' }),
} satisfies Meta<typeof NavList>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Groups: Story = {
  render: () => ({
    components: { NavList },
    setup: () => ({ nav, settings: [{ label: 'Staff', icon: icon('user') }, { label: 'Price list', icon: icon('list') }, { label: 'Integrations', icon: icon('settings'), disabled: true }] }),
    template: '<div class="sb-card sb-stack" style="max-width: 16rem; padding: .5rem"><NavList :items="nav" /><NavList title="Settings" :items="settings" /></div>',
  }),
}

export const Branches: Story = {
  parameters: docs('An item with `children` is a branch: in the sidebar it folds and unfolds in place and opens by itself when it holds the current page, in a collapsed rail or a horizontal bar it opens as a popover. The branch keeps a badge of what waits inside while it is folded.'),
  render: () => ({
    components: { NavList },
    setup: () => ({
      items: [
        { label: 'Calls', icon: icon('phone'), badge: 4, children: [{ label: 'Journal', href: '#journal', icon: icon('phone-call') }, { label: 'Lines', href: '#lines', icon: icon('hash') }, { label: 'Sources', href: '#sources', icon: icon('globe') }] },
        { label: 'Clients', icon: icon('users'), children: [{ label: 'Patients', href: '#patients', icon: icon('users'), active: true }, { label: 'Staff', href: '#staff', icon: icon('id-card') }] },
        { label: 'Management', icon: icon('settings'), children: [{ label: 'Scheduler', href: '#scheduler', icon: icon('clock') }, { label: 'Queues', href: '#queues', icon: icon('list') }, { label: 'Roles', href: '#roles', icon: icon('shield') }] },
      ],
    }),
    template: '<div class="sb-card" style="max-width: 16rem; padding: .5rem"><NavList :items="items" orientation="vertical" /></div>',
  }),
}
