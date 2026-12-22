import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { reactive, ref } from 'vue'
import { AppShell } from '../../src/index.ts'
import type { NavGroup } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'
import { icon } from '../nav.ts'

const sample: NavGroup[] = [
  {
    items: [
      { label: 'Overview', icon: icon('layout-grid'), active: true },
      { label: 'Clients', icon: icon('users'), badge: 3 },
      { label: 'Calls', icon: icon('phone'), badge: 12 },
      { label: 'Calendar', icon: icon('calendar') },
      { label: 'Reports', icon: icon('list') },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { label: 'Team', icon: icon('user') },
      { label: 'Settings', icon: icon('settings') },
    ],
  },
]

const live = () => {
  const groups = reactive(sample.map(group => ({ ...group, items: group.items.map(item => ({ ...item })) })))
  const all = groups.flatMap(group => group.items)
  for (const item of all) {
    item.onSelect = () => all.forEach(other => (other.active = other === item))
  }
  return groups
}

const brand = `<template #brand="{ collapsed }"><span class="sb-brand"><span class="sb-brand__mark">M</span><span v-if="!collapsed">Momo Desk</span></span></template>`
const actions = `<template #actions><NavigationSwitcher /><ThemeSwitcher /><LocaleSwitcher display="icon" /><FullscreenButton /><Avatar name="Lilit Sargsyan" size="sm" /></template>`
const search = `<template #header><Input placeholder="Search clients, deals, calls" aria-label="Search" style="max-width: 22rem"><template #leading><Icon name="lucide:search" /></template></Input></template>`
const page = (lines = 4) => `
  <div class="sb-stack">
    <Panel title="Overview" description="Friday, 6 November"><Skeleton :lines="${lines}" /></Panel>
    <div class="sb-grid"><Panel v-for="n in 3" :key="n" :title="'Widget ' + n"><Skeleton :lines="3" /></Panel></div>
  </div>`

const meta: Meta = {
  title: 'Components/Layout/AppShell',
  component: AppShell,
  args: { navigation: 'start', reveal: 'always', rail: 'labels', header: 'inset', mobile: 'drawer', breakpoint: 1024, collapsible: true },
  argTypes: {
    navigation: { control: 'inline-radio', options: ['start', 'end', 'top', 'bottom'], description: 'Where the navigation lives. The same NavList turns vertical, horizontal or into tabs.' },
    reveal: { control: 'inline-radio', options: ['always', 'hover', 'scroll'], description: 'hover hides it until the pointer reaches its edge; scroll hides a bar while the page goes down.' },
    rail: { control: 'inline-radio', options: ['labels', 'icons'], description: 'What a collapsed sidebar shows: icons with short labels, as the rail of Material 3, or icons with tooltips.' },
    header: { control: 'inline-radio', options: ['inset', 'full'] },
    mobile: { control: 'inline-radio', options: ['drawer', 'bottom'], description: 'What a sidebar becomes on a narrow window.' },
  },
  parameters: {
    bleed: true,
    ...docs(`
The frame of an app. Where the navigation lives is a prop, not another layout:

- **start** and **end**: a sidebar that collapses to a rail of icons with tooltips;
- **top**: a bar of links next to the brand;
- **bottom**: a tab bar, an island on a wide window and a full-width bar on a phone.

\`reveal="hover"\` keeps the navigation away until the pointer reaches its edge and slides it in; \`reveal="scroll"\` hides a bar while the page goes down and brings it back on the way up. On a window narrower than \`breakpoint\` a sidebar becomes a drawer behind the menu button, or a tab bar with \`mobile="bottom"\`.

\`NavigationSwitcher\` in \`actions\` lets the person choose the place and the reveal; the navigation flies to its new edge. \`persist\` keeps the choice in localStorage under that key.

Pass the navigation as data with \`items\` (plain items or groups with titles), or put NavList components into the \`nav\` slot. \`actions\` holds the switchers and the account, \`aside\` a second column for details.
`),
  },
}
export default meta

const shell = (extra = '', content = page()) => `
  <AppShell v-bind="args" :items="groups" v-model:collapsed="collapsed">
    ${brand}
    ${search}
    ${actions}
    ${extra}
    ${content}
  </AppShell>`

const story = (template: string, args: Record<string, unknown> = {}, text?: string): StoryObj => ({
  args,
  ...(text ? { parameters: note(text) } : {}),
  render: ({ collapsed, ...rest }: Record<string, unknown>) => ({ components: kit, setup: () => ({ args: rest, groups: live(), collapsed: ref(Boolean(collapsed)) }), template }),
})

export const Playground = story(shell(), { persist: 'momo-storybook-shell' }, 'Choose the place of the navigation with the button at the start of the actions: the choice stays after a reload.')

export const Rail = story(shell(), { collapsed: true }, 'A collapsed sidebar is a rail of Material 3: the icon in a pill, a short label under it, badges on the pill, groups apart by a line.')

export const RailOfIcons = story(shell(), { collapsed: true, rail: 'icons' }, 'A narrower rail with icons only: the name comes in a tooltip and in aria-label.')

export const EndSidebar = story(shell('<template #aside><div style="padding: var(--m-space-lg)"><Panel title="Ani Petrosyan" description="Client since March 2024"><Skeleton :lines="5" /></Panel></div></template>'), { navigation: 'end', header: 'full' }, 'The sidebar at the end, the header across the whole width and a column of details in `aside`.')

export const TopBar = story(shell(), { navigation: 'top' }, 'Links in the header next to the brand, the active one underlined. On a narrow window they move into a drawer.')

export const BottomTabs = story(shell(), { navigation: 'bottom' }, 'A tab bar: an island at the foot of a wide window, a full bar with the safe area on a phone.')

export const RevealOnHover = story(shell(), { reveal: 'hover' }, 'The sidebar waits off screen. Move the pointer to the start edge: it slides in, and leaves again when the pointer goes away. Tab into it from the keyboard works too.')

export const RevealTopOnHover = story(shell(), { navigation: 'top', reveal: 'hover' }, 'The whole header waits above the page and slides down when the pointer reaches the top edge.')

export const RevealBottomOnHover = story(shell(), { navigation: 'bottom', reveal: 'hover' }, 'The tab bar waits under the page. Move the pointer to the bottom edge, where a handle shows the way: the bar rises.')

const longNav = (): NavGroup[] => Array.from({ length: 6 }, (_, group) => ({
  title: `Section ${group + 1}`,
  items: Array.from({ length: 5 }, (_, item) => ({ label: `Page ${group * 5 + item + 1}`, icon: icon('list') })),
}))

export const LongNavigation: StoryObj = {
  parameters: note('A long navigation scrolls on its own: the brand and the footer stay in place.'),
  render: args => ({ components: kit, setup: () => ({ args, groups: longNav() }), template: `<AppShell v-bind="args" :items="groups">${brand}${page()}</AppShell>` }),
  play: async ({ canvasElement }) => {
    const sidebar = canvasElement.querySelector('.m-app-shell > [data-part="sidebar"]') as HTMLElement
    const brandPart = sidebar.querySelector(':scope > [data-part="brand"]') as HTMLElement
    const nav = sidebar.querySelector(':scope > [data-part="nav"]') as HTMLElement
    const top = brandPart.getBoundingClientRect().top
    await expect(nav.scrollHeight).toBeGreaterThan(nav.clientHeight)
    nav.scrollTop = nav.scrollHeight
    sidebar.scrollTop = sidebar.scrollHeight
    await expect(nav.scrollTop).toBeGreaterThan(0)
    await expect(sidebar.scrollTop).toBe(0)
    await expect(brandPart.getBoundingClientRect().top).toBe(top)
  },
}

export const HideOnScroll = story(shell('', page(40)), { navigation: 'bottom', reveal: 'scroll' }, 'Scroll down: the tab bar leaves. Scroll up a little: it comes back.')

export const PhoneWithTabs = {
  ...story(shell(), { mobile: 'bottom' }, 'The same sidebar app on a phone: `mobile="bottom"` turns it into a tab bar.'),
  globals: { viewport: { value: 'mobile2', isRotated: false } },
}

const guide: NavGroup[] = [
  { title: 'Start', items: [{ label: 'Installation', active: true, href: '#installation' }, { label: 'First page', href: '#first-page' }] },
  { title: 'Guides', items: [{ label: 'Themes', href: '#themes' }, { label: 'Forms', href: '#forms' }, { label: 'Tables', href: '#tables' }] },
]
const documentation = `
  <template #brand><span class="sb-brand"><span class="sb-brand__mark">M</span>Momo Docs</span></template>
  <template #header><Input placeholder="Search the docs" aria-label="Search" style="max-width: 20rem" /></template>
  <template #actions><ThemeSwitcher /></template>
  <Container size="prose" as="article"><Stack gap="md"><Heading :level="1">Installation</Heading><Text>Add the package, register the plugin and import the styles.</Text><Text>The next chapter builds the first page.</Text></Stack></Container>`

export const Documentation: StoryObj = {
  parameters: note('A site of documentation: groups of links without icons, no rail and no button that collapses the column.'),
  render: () => ({ components: kit, setup: () => ({ guide }), template: `<AppShell :items="guide" :collapsible="false" header="full">${documentation}</AppShell>` }),
}

export const DocumentationOnAPhone: StoryObj = {
  parameters: note('The same site below its `breakpoint`: the links move into a drawer. Escape closes it and the focus goes back to the button of the menu.'),
  render: () => ({ components: kit, setup: () => ({ guide }), template: `<AppShell :items="guide" :collapsible="false" header="full" :breakpoint="6000">${documentation}</AppShell>` }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const menu = await canvas.findByRole('button', { name: 'Open the menu' })
    await userEvent.click(menu)
    const drawer = canvas.getByRole('complementary')
    await waitFor(() => expect(drawer).toContainElement(document.activeElement as HTMLElement))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(menu).toHaveFocus())
    await expect(drawer).toHaveAttribute('inert')
    const shell = canvasElement.querySelector('.m-app-shell') as HTMLElement
    await expect(canvas.getByRole('main').getBoundingClientRect().width).toBe(shell.getBoundingClientRect().width)
  },
}
