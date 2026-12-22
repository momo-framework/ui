import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { DataTable } from '../src/index.ts'

describe('DataTable reorder with a sort', () => {
  it('warns only when a local sort is asked of a reorderable table', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const columns = [{ key: 'name', label: 'Name', sortable: true }]
    const rows = [{ id: 1, name: 'Ani' }]
    const quiet = mount(DataTable, { props: { columns, rows, rowKey: 'id', reorderable: true } })
    expect(warn).not.toHaveBeenCalled()
    await quiet.setProps({ sort: { key: 'name', direction: 'asc' as const } })
    expect(warn.mock.calls.flat().join(' ')).toContain('a local `sort` is not applied')
    quiet.unmount()
    warn.mockRestore()
  })
})
