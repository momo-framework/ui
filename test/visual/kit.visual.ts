import { createTheme, presets } from '@momo-framework/themes'
import type { PresetName } from '@momo-framework/themes'
import { mount } from '@vue/test-utils'
import { page } from 'vitest/browser'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import type { Component } from 'vue'
import { applyPreset, createConfig, CONFIG } from '../../src/index.ts'
import { components } from '../../src/all.ts'

const PRESETS: PresetName[] = ['material', 'carbon', 'fluent']
const SCHEMES = ['light', 'dark'] as const

const rows = [
  { id: 1, name: 'Ani Petrosyan', phone: '+374 91 204 118', status: 'Booked' },
  { id: 2, name: 'Davit Hakobyan', phone: '+374 93 551 020', status: 'Waiting' },
  { id: 3, name: 'Lilit Sargsyan', phone: '+374 77 908 341', status: 'Done' },
]

const FORMS = `
  <div id="shot" style="display: grid; gap: 16px; inline-size: 720px; padding: 16px; background: var(--m-surface-base); color: var(--m-text-default)">
    <div style="display: flex; flex-wrap: wrap; gap: 8px">
      <Button>Save</Button>
      <Button variant="soft">Soft</Button>
      <Button variant="outline" tone="neutral">Outline</Button>
      <Button variant="ghost" tone="neutral">Ghost</Button>
      <Button tone="negative">Delete</Button>
      <Button disabled>Off</Button>
      <Button size="sm">Small</Button>
      <Button size="lg">Large</Button>
    </div>
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px">
      <Field label="Name" hint="As in the passport"><Input model-value="Ani Petrosyan" /></Field>
      <Field label="Phone" error="Write the phone with the code" required><Input model-value="91 204" /></Field>
      <Field label="Doctor"><Select :options="[{ value: 'a', label: 'Dr. Hakobyan' }]" model-value="a" /></Field>
      <Field label="Visit"><DateRangePicker from="2026-11-09" to="2026-11-13" locale="en" /></Field>
      <Field label="Note"><Textarea model-value="Allergic to penicillin" :rows="2" /></Field>
      <Field label="Rating"><Rating :model-value="3" /></Field>
    </div>
    <div style="display: flex; flex-wrap: wrap; gap: 16px; align-items: center">
      <Checkbox :model-value="true">Reminder</Checkbox>
      <Checkbox :model-value="false">Newsletter</Checkbox>
      <Switch :model-value="true" aria-label="On" />
      <Switch :model-value="false" aria-label="Off" />
      <RadioGroup :options="[{ value: 'a', label: 'Cash' }, { value: 'b', label: 'Card' }]" model-value="b" aria-label="Payment" orientation="horizontal" />
      <Slider :model-value="40" aria-label="Volume" style="inline-size: 160px" />
    </div>
    <Tabs :items="[{ value: 'a', label: 'Visits' }, { value: 'b', label: 'Calls' }, { value: 'c', label: 'Files' }]" model-value="a" label="Record" />
    <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center">
      <Badge tone="positive">Paid</Badge><Badge tone="warning">Due</Badge><Badge tone="negative">Late</Badge>
      <Tag>Therapy</Tag><Tag tone="primary" removable>Primary</Tag>
      <Avatar name="Ani Petrosyan" /><Progress :value="60" aria-label="Upload" style="inline-size: 160px" />
    </div>
    <Alert tone="info" title="New version">Reload the page to get it.</Alert>
    <DataTable :rows="rows" :columns="[{ key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' }, { key: 'status', label: 'Status' }]" row-key="id" selectable="multiple" :selection="[2]" label="Patients" />
  </div>`

const OVERLAYS = `
  <div id="shot" style="position: relative; inline-size: 720px; block-size: 420px; padding: 16px; background: var(--m-surface-base)">
    <Menu :items="[{ label: 'Edit', shortcut: 'E' }, { label: 'Share', items: [{ label: 'Copy link' }] }, { label: 'View', group: 'View', kind: 'checkbox', checked: true }, { label: 'Delete', tone: 'negative', separated: true }]" placement="bottom-start" label="Actions">
      <template #trigger="{ props }"><Button id="menu" v-bind="props" variant="outline" tone="neutral">Actions</Button></template>
    </Menu>
    <div style="position: absolute; inset-inline-start: 360px; inset-block-start: 16px"><Calendar model-value="2025-03-12" /></div>
  </div>`

const MODALS = (position: 'center' | 'end') => `
  <div id="shot" style="position: relative; inline-size: 800px; block-size: 480px; padding: 16px; box-sizing: border-box; background: var(--m-surface-canvas); color: var(--m-text-default)">
    <Panel title="Patients">Ani Petrosyan, Davit Hakobyan</Panel>
    <Dialog :open="true" title="Clinic" description="Language of the clinic" position="${position}" size="sm">
      <Field label="Language"><Select :options="[{ value: 'hy', label: 'Armenian' }]" model-value="hy" /></Field>
      <template #footer><Button variant="outline" tone="neutral">Cancel</Button><Button>Save</Button></template>
    </Dialog>
  </div>`

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.documentElement.removeAttribute('data-theme')
})

async function shoot(template: string, preset: PresetName, scheme: typeof SCHEMES[number], before?: () => Promise<void>) {
  applyPreset(createTheme(presets[preset], {}))
  document.documentElement.dataset.theme = scheme
  wrapper = mount(defineComponent({ components: components as unknown as Record<string, Component>, setup: () => ({ rows }), template }), {
    attachTo: document.body,
    global: { provide: { [CONFIG as symbol]: createConfig({ motion: false }) } },
  })
  await nextTick()
  await before?.()
  await document.fonts.ready
  return page.elementLocator(document.getElementById('shot') as HTMLElement)
}

describe.each(PRESETS)('%s', (preset) => {
  it.each(SCHEMES)('forms and data, %s', async (scheme) => {
    const shot = await shoot(FORMS, preset, scheme)
    await expect.element(shot).toMatchScreenshot(`forms-${preset}-${scheme}`)
  })

  it.each(SCHEMES)('overlays, %s', async (scheme) => {
    const shot = await shoot(OVERLAYS, preset, scheme, async () => {
      document.getElementById('menu')?.click()
      await vi.waitFor(() => expect(document.querySelector('[role="menu"]')).not.toBeNull())
      await new Promise(resolve => requestAnimationFrame(resolve))
      await new Promise(resolve => requestAnimationFrame(resolve))
    })
    await expect.element(shot).toMatchScreenshot(`overlays-${preset}-${scheme}`)
  })
})

describe('a dialog and a side panel over the page', () => {
  it.each(SCHEMES.flatMap(scheme => (['center', 'end'] as const).map(position => [position, scheme] as const)))('%s, %s', async (position, scheme) => {
    await shoot(MODALS(position), 'material', scheme)
    await new Promise(resolve => requestAnimationFrame(resolve))
    await expect.element(page.elementLocator(document.body)).toMatchScreenshot(`modals-${position}-${scheme}`)
  })
})
