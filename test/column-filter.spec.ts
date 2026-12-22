import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { DataTable } from '../src/index.ts'
import type { Column } from '../src/index.ts'
import { sheet } from './sheets.ts'

interface Holiday {
  id: number
  name: string
  kind: string
  active: boolean
}

const rows: Holiday[] = [{ id: 1, name: 'New Year', kind: 'closed', active: true }]

const columns: Column<Holiday>[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'kind', label: 'Kind', filter: { multiple: true, options: [{ value: 'closed', label: 'Closed' }, { value: 'short', label: 'Short day' }] } },
  { key: 'active', label: 'Active', filter: { options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] } },
]

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const table = (filters: Record<string, string[]> = {}) => {
  const wrapper = mount(DataTable, {
    attachTo: document.body,
    props: { 'rows': rows, 'columns': columns, 'rowKey': 'id', 'filters': filters, 'onUpdate:filters': (value: Record<string, string[]>) => wrapper.setProps({ filters: value }) },
  } as never) as unknown as { props: (name: string) => unknown, setProps: (props: object) => Promise<void> } & ReturnType<typeof mount>
  return wrapper
}

const open = async (wrapper: ReturnType<typeof table>, column: string) => {
  await wrapper.get(`[aria-label="Filter: ${column}"]`).trigger('click')
  await tick()
}

const pick = async (label: string) => {
  const item = [...document.querySelectorAll<HTMLElement>('[role^="menuitem"]')].find(el => el.textContent?.trim() === label)!
  item.click()
  await tick()
}

describe('DataTable column filter', () => {
  it('draws a filter only on columns that have one, named after the column', () => {
    const wrapper = table()
    expect(wrapper.findAll('[data-part="filter"]').map(button => button.attributes('aria-label'))).toEqual(['Filter: Kind', 'Filter: Active'])
    expect(wrapper.find('th[data-filtered]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('picks one value or all for a single filter', async () => {
    const wrapper = table()
    await open(wrapper, 'Active')
    expect([...document.querySelectorAll('[role="menuitemradio"]')].map(el => el.textContent?.trim())).toEqual(['All', 'Yes', 'No'])
    await pick('No')
    expect(wrapper.props('filters')).toEqual({ active: ['no'] })
    expect(wrapper.find('[aria-label="Filter: Active"]').attributes('data-active')).toBeDefined()
    expect(wrapper.find('th[data-filtered]').text()).toContain('Active')
    await open(wrapper, 'Active')
    await pick('All')
    expect(wrapper.props('filters')).toEqual({})
    wrapper.unmount()
  })

  it('adds and removes values of a multiple filter and clears them', async () => {
    const wrapper = table({ active: ['yes'] })
    await open(wrapper, 'Kind')
    expect(document.querySelector('[role="menuitem"]')?.getAttribute('aria-disabled')).toBe('true')
    await pick('Closed')
    expect(wrapper.props('filters')).toEqual({ active: ['yes'], kind: ['closed'] })
    await open(wrapper, 'Kind')
    await pick('Short day')
    expect(wrapper.props('filters')).toEqual({ active: ['yes'], kind: ['closed', 'short'] })
    await open(wrapper, 'Kind')
    await pick('Closed')
    expect(wrapper.props('filters')).toEqual({ active: ['yes'], kind: ['short'] })
    await open(wrapper, 'Kind')
    await pick('Clear filter')
    expect(wrapper.props('filters')).toEqual({ active: ['yes'] })
    wrapper.unmount()
  })

  it('marks an active filter by a filled funnel in the primary colour, never by a background', () => {
    const css = sheet('components/table.css')
    const rule = (selector: string) => new RegExp(`${selector.replace(/[[\]().*]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
    const active = rule('.m-table :where([data-scope=\'table\'])[data-part=\'filter\'][data-active]')
    const wrapper = table({ kind: ['closed'] })

    expect(active).toContain('color: var(--m-primary-text)')
    expect(active).not.toContain('background')
    expect(rule('.m-table :where([data-scope=\'table\'])[data-part=\'filter\'][data-active] path')).toContain('fill: currentColor')
    expect(wrapper.find('[data-part="filter"][data-active] path').attributes('d')).toMatch(/^M10 20/)
    wrapper.unmount()
  })
})
