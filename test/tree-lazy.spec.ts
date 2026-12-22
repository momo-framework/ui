import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { Tree } from '../src/index.ts'
import type { TreeNode } from '../src/index.ts'

const tree = (props: Record<string, unknown> & { nodes: TreeNode[] }) => {
  const wrapper: ReturnType<typeof mount<typeof Tree>> = mount(Tree, {
    attachTo: document.body,
    props: { 'expanded': [], 'onUpdate:expanded': (value: string[]): unknown => wrapper.setProps({ expanded: value }), ...props },
  })
  return wrapper
}

describe('Tree lazy children', () => {
  it('loads children on open, shows the wait, retries after a failure and drops an answer after a close', async () => {
    const asks: { node: TreeNode, signal: AbortSignal, resolve: (nodes: TreeNode[]) => void, reject: (error: Error) => void }[] = []
    const load = (node: TreeNode, signal: AbortSignal) => new Promise<TreeNode[]>((resolve, reject) => asks.push({ node, signal, resolve, reject }))
    const wrapper = tree({ nodes: [{ id: 'docs', label: 'Docs', lazy: true }, { id: 'empty', label: 'Empty', lazy: true }], load })
    const docs = () => wrapper.get('[data-node-id="docs"]')
    expect(docs().attributes('aria-expanded')).toBe('false')
    await docs().trigger('keydown', { key: 'ArrowRight' })
    expect(docs().attributes('aria-expanded')).toBe('true')
    expect(docs().attributes('aria-busy')).toBe('true')
    expect(wrapper.get('[data-part="status"]').text()).toBe('Loading')
    asks[0]!.reject(new Error('offline'))
    await flushPromises()
    expect(wrapper.get('[data-part="status"]').text()).toContain('Could not load')
    await docs().trigger('keydown', { key: 'ArrowRight' })
    expect(asks).toHaveLength(2)
    asks[1]!.reject(new Error('offline'))
    await flushPromises()
    await wrapper.get('[data-part="retry"]').trigger('click')
    asks[2]!.resolve([{ id: 'a', label: 'A' }])
    await flushPromises()
    expect(wrapper.find('[data-part="status"]').exists()).toBe(false)
    expect(wrapper.find('[data-node-id="a"]').exists()).toBe(true)
    await docs().trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement?.getAttribute('data-node-id')).toBe('a')

    const empty = () => wrapper.get('[data-node-id="empty"]')
    await empty().trigger('click')
    await empty().trigger('click')
    expect(asks[3]!.signal.aborted).toBe(true)
    asks[3]!.resolve([{ id: 'late', label: 'Late' }])
    await flushPromises()
    await empty().trigger('click')
    asks[4]!.resolve([])
    await flushPromises()
    expect(empty().attributes('aria-expanded')).toBeUndefined()
    await wrapper.get('[data-node-id="docs"]').trigger('keydown', { key: '*' })
    wrapper.unmount()
  })

  it('cancels the waits on unmount and opens lazy siblings with the star', async () => {
    const signals: AbortSignal[] = []
    const load = (_: TreeNode, signal: AbortSignal) => new Promise<TreeNode[]>(() => signals.push(signal))
    const wrapper = tree({ nodes: [{ id: 'a', label: 'A', lazy: true }, { id: 'b', label: 'B', lazy: true }], load })
    await wrapper.get('[data-node-id="a"]').trigger('keydown', { key: '*' })
    expect(wrapper.props('expanded')).toEqual(['a', 'b'])
    expect(signals).toHaveLength(2)
    wrapper.unmount()
    expect(signals.every(signal => signal.aborted)).toBe(true)
  })

  it('opens without load when the node is lazy and nothing is given', async () => {
    const wrapper = tree({ nodes: [{ id: 'a', label: 'A', lazy: true }] })
    await wrapper.get('[data-node-id="a"]').trigger('click')
    expect(wrapper.props('expanded')).toEqual(['a'])
    expect(wrapper.find('[data-part="status"]').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('Tree data', () => {
  it('walks a branch 5000 levels deep and skips a node that is its own ancestor', async () => {
    const deep: TreeNode = { id: 'n0', label: 'n0' }
    let at = deep
    const ids = ['n0']
    for (let level = 1; level < 5000; level++) {
      const next = { id: `n${level}`, label: `n${level}` }
      at.children = [next]
      at = next
      ids.push(next.id)
    }
    const wrapper = tree({ nodes: [deep], expanded: ids, virtual: true })
    expect(wrapper.findAll('[role="treeitem"]').length).toBeGreaterThan(0)
    wrapper.unmount()

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const loop: TreeNode = { id: 'loop', label: 'Loop', children: [] }
    loop.children!.push(loop)
    const looped = tree({ nodes: [loop], expanded: ['loop'] })
    expect(looped.findAll('[role="treeitem"]')).toHaveLength(2)
    expect(warn.mock.calls.flat().join(' ')).toContain('"loop" is its own ancestor')
    warn.mockRestore()
    looped.unmount()
  })

  it('jumps by letter from the last row to the first', async () => {
    const wrapper = tree({ nodes: [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }, { id: 'c', label: 'Ash' }] })
    await wrapper.get('[data-node-id="c"]').trigger('keydown', { key: 'a' })
    expect(document.activeElement?.getAttribute('data-node-id')).toBe('a')
    await wrapper.get('[data-node-id="a"]').trigger('keydown', { key: 'z' })
    expect(document.activeElement?.getAttribute('data-node-id')).toBe('a')
    wrapper.unmount()
  })
})
