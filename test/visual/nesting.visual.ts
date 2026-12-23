import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import type { Component, VNode } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, Calendar, Card, Carousel, Combobox, DataTable, Field, Menu, NavList, Rating, Select, Tabs, Tree } from '../../src/index.ts'

const STYLES = ['display', 'width', 'height', 'color', 'background-color', 'font-size', 'font-weight', 'padding', 'margin', 'border', 'border-radius', 'gap', 'flex', 'opacity', 'rotate', 'text-align', 'vertical-align']

const PARTS = ['item', 'icon', 'description', 'label', 'toggle', 'link', 'input', 'trigger', 'clear', 'separator', 'tab', 'spinner', 'track', 'dot', 'title', 'marker', 'day', 'cell', 'option', 'group', 'hint', 'check', 'chevron', 'value', 'shortcut', 'heading', 'remove', 'name', 'size', 'part', 'period']

const strangers = (): VNode[] => PARTS.map(part => h('i', { 'data-scope': 'own', 'data-part': part }, part))

const kit = (): VNode[] => [
  h(Tree as Component, { 'nodes': [{ key: 'a', label: 'A', children: [{ key: 'b', label: 'B' }] }], 'expanded': ['a'], 'aria-label': 'Rooms' }),
  h(NavList as Component, { items: [{ label: 'Home', href: '#' }, { label: 'More', items: [{ label: 'Deep', href: '#' }] }], label: 'Pages' }),
  h(Field as Component, { label: 'Name', hint: 'As in the passport' }, { default: () => h('input', { 'data-scope': 'own', 'data-part': 'input' }) }),
  h(Tabs as Component, { items: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], modelValue: 'a' }),
  h(Rating as Component, { 'modelValue': 3, 'aria-label': 'Mark' }),
  h(Calendar as Component, { modelValue: '2026-12-22' }),
]

const inside = (): VNode => h('div', { class: 'probe', style: 'position: static; pointer-events: none; width: 400px; font: 16px/1.5 sans-serif; color: rgb(1, 2, 3); text-align: start; white-space: normal; cursor: auto; letter-spacing: normal' }, [...strangers(), ...kit()])

const read = (root: Element) => [...root.querySelectorAll('*')].filter(node => !node.closest('svg') || node.tagName === 'svg').map((node) => {
  const style = getComputedStyle(node)
  return `${node.getAttribute('data-scope') ?? ''}/${node.getAttribute('data-part') ?? node.tagName}: ${STYLES.map(name => `${name}=${style.getPropertyValue(name)}`).join('; ')}`
})

const people = [{ value: 'a', label: 'A', description: 'First' }]

const hosts: Record<string, () => VNode> = {
  'Menu item': () => h(Menu as Component, { items: [{ label: 'A' }], label: 'Menu' }, { item: inside, trigger: ({ props }: { props: object }) => h('button', { ...props, id: 'open' }, 'Open') }),
  'Menu trigger': () => h(Menu as Component, { items: [{ label: 'A' }], label: 'Menu' }, { trigger: inside }),
  'Select value': () => h(Select as Component, { options: people, modelValue: 'a' }, { value: inside }),
  'Select chip': () => h(Select as Component, { options: people, multiple: true, chips: true, modelValue: ['a'] }, { chip: inside }),
  'Select option': () => h(Select as Component, { open: true, options: people, modelValue: 'a' }, { option: inside }),
  'Select footer': () => h(Select as Component, { open: true, options: people }, { footer: inside }),
  'Combobox leading': () => h(Combobox as Component, { options: people }, { leading: inside }),
  'DataTable cell': () => h(DataTable as Component, { rows: [{ id: 1, a: 'A' }], columns: [{ key: 'a', label: 'A' }] }, { 'cell-a': inside }),
  'DataTable header': () => h(DataTable as Component, { rows: [{ id: 1, a: 'A' }], columns: [{ key: 'a', label: 'A', sortable: true }] }, { 'header-a': inside }),
  'Field': () => h(Field as Component, { label: 'Visit' }, { default: inside }),
  'Carousel slide': () => h(Carousel as Component, { items: [1], label: 'Photos' }, { default: inside }),
  'Card': () => h(Card as Component, { title: 'Visit' }, { default: inside }),
}

const settle = async () => {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 60))
}

describe('a component inside a slot of another', () => {
  afterEach(() => document.body.replaceChildren())

  it.each(Object.keys(hosts))('%s leaves its styles alone', async (name) => {
    applyPreset(createTheme(presets.material))
    const stubs = { 'transition': false, 'transition-group': false }
    const alone = mount({ render: inside }, { attachTo: document.body, global: { stubs } })
    const host = mount({ render: hosts[name]! }, { attachTo: document.body, global: { stubs } })
    document.getElementById('open')?.click()
    await settle()
    const wanted = read(alone.element)
    const probes = [...document.querySelectorAll('.probe')].filter(probe => probe !== alone.element)
    expect(probes.length).toBeGreaterThan(0)
    for (const probe of probes) {
      expect(read(probe)).toEqual(wanted)
    }
    host.unmount()
    alone.unmount()
  })
})
