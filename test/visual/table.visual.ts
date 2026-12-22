import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import type { App, Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, DataTable, install } from '../../src/index.ts'
import type { Column } from '../../src/index.ts'

interface Visit { id: number, name: string, status: string, source: string, created: string }

const rows: Visit[] = [
  { id: 1, name: 'Anahit Harutyunyan-Petrosyan', status: 'Confirmed by phone', source: 'Instagram', created: '9 December 2026' },
  { id: 2, name: 'Davit', status: 'New', source: 'A friend told about the clinic', created: '10 December 2026' },
]

const tables: Record<string, Column<Visit>[]> = {
  'columns that leave': [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'status', label: 'Status', width: '10rem', priority: 1 },
    { key: 'source', label: 'Where from', width: '9rem', priority: 3 },
    { key: 'created', label: 'Created', width: '10rem', sortable: true, priority: 2 },
  ],
  'columns that grow': [
    { key: 'name', label: 'Name', min: '12rem', grow: 2 },
    { key: 'status', label: 'Status', min: '8rem', grow: 1 },
    { key: 'source', label: 'Where from', width: '9rem', priority: 1 },
    { key: 'created', label: 'Created', width: '10rem', align: 'end', priority: 2 },
  ],
  'a first column that leaves': [
    { key: 'name', label: 'Name', width: '16rem', priority: 1 },
    { key: 'status', label: 'Status', width: '10rem' },
    { key: 'created', label: 'Created', width: '30%' },
  ],
}

let app: App | undefined

afterEach(() => {
  app?.unmount()
  app = undefined
  document.body.innerHTML = ''
})

const appOf = (props: object) => {
  const made = createSSRApp(defineComponent({ render: () => h(DataTable as Component, { rows, rowKey: 'id', ...props }) }))
  install(made, { preset: false })
  return made
}

const cells = (root: Element) => [...root.querySelectorAll('thead tr > *, tbody tr > *')]
  .map(cell => ({ text: (cell.textContent as string).trim(), box: cell.getBoundingClientRect() }))
  .filter(({ box }) => box.width > 0)
  .map(({ text, box }) => `${text} ${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.width.toFixed(1)} ${box.height.toFixed(1)}`)

describe('a table drawn by the server', () => {
  for (const [name, columns] of Object.entries(tables)) {
    for (const extra of [{}, { selectable: 'multiple', reorderable: true }, { loading: true, rows: [] }, { rows: [] }]) {
      it(`keeps its place when the page wakes up: ${name}, ${JSON.stringify(extra)}`, async () => {
        applyPreset(createTheme(presets.material))
        const warned = vi.spyOn(console, 'warn')
        const html = await renderToString(appOf({ columns, ...extra }))
        for (const width of 'rows' in extra && !('loading' in extra) ? [280] : [280, 330, 400, 470, 520, 600, 640, 760, 1000]) {
          const frame = document.createElement('div')
          frame.style.width = `${width}px`
          frame.innerHTML = html
          document.body.append(frame)
          const before = cells(frame)
          app = appOf({ columns, ...extra })
          app.mount(frame)
          await nextTick()
          await nextTick()
          expect(frame.querySelector('style')).toBeNull()
          expect(cells(frame), String(width)).toEqual(before)
          app.unmount()
          app = undefined
          frame.remove()
        }
        expect(warned).not.toHaveBeenCalled()
      })
    }
  }
})
