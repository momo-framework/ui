import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, effectScope, h, nextTick, ref } from 'vue'
import type { Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createTheme, presets } from '@momo-framework/themes'
import { useVirtual } from '../src/composables/virtual.ts'
import { AppShell, applyPreset, Combobox, DataTable, Dialog, install, Menu, Popover, Select, ToastViewport, Tooltip, useColorMode, useDismiss, useFloating, useFocusTrap, useLocale, useScrollLock, withViewTransition } from '../src/index.ts'

const withoutPage = async <T>(run: () => T | Promise<T>): Promise<T> => {
  vi.stubGlobal('document', undefined)
  vi.stubGlobal('window', undefined)
  vi.stubGlobal('matchMedia', undefined)
  vi.stubGlobal('getComputedStyle', undefined)
  vi.stubGlobal('requestAnimationFrame', undefined)
  vi.stubGlobal('cancelAnimationFrame', undefined)
  try {
    return await run()
  }
  finally {
    vi.unstubAllGlobals()
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('hydration', () => {
  it('renders a table with columns that may leave on the server, with every column', async () => {
    const server = createSSRApp(defineComponent({
      render: () => h(DataTable as Component, { rows: [{ id: 1, name: 'Anna', phone: '091' }], rowKey: 'id', columns: [{ key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone', priority: 1 }] }),
    }))
    install(server, { preset: false })
    const html = await withoutPage(() => renderToString(server))
    expect(html).toContain('Phone')
    expect(html).toContain('@container')
    expect(html).not.toMatch(/<style>[^<]*[&"][^<]*<\/style>/)
  })

  it('draws every width of a table on the server, without a step no width reaches', async () => {
    const html = async (props: object) => {
      const server = createSSRApp(defineComponent({ render: () => h(DataTable as Component, { rows: [{ id: 1 }], rowKey: 'id', ...props }) }))
      install(server, { preset: false })
      return withoutPage(() => renderToString(server))
    }
    const steps = (text: string) => [...text.matchAll(/@container ([^{]+) \{/g)].map(found => found[1])
    expect(steps(await html({ columns: [{ key: 'id', label: 'Id' }, { key: 'a', label: 'A', width: '2rem', priority: 2 }, { key: 'b', label: 'B', width: '1rem', priority: 1 }] }))).toEqual(['(min-width: 11rem)', '(not (min-width: 11rem))'])
    expect(steps(await html({ columns: [{ key: 'id', label: 'Id' }, { key: 'a', label: 'A', width: '9rem', priority: 2 }, { key: 'b', label: 'B', priority: 1 }] }))).toEqual(['(min-width: 25rem)', '(min-width: 18.5rem) and (not (min-width: 25rem))', '(not (min-width: 18.5rem))'])
    expect(steps(await html({ columns: [{ key: 'id', label: 'Id' }, { key: 'a', label: 'A', grow: 1 }] }))).toEqual(['(min-width: 0)'])
    expect(steps(await html({ columns: [{ key: 'id', label: 'Id' }] }))).toEqual([])
    expect(await html({ rows: [], columns: [{ key: 'id', label: 'Id' }, { key: 'a', label: 'A', priority: 1 }] })).toContain('colspan="2"')
  })

  it('renders overlays in place on the server and moves them to the body after the page wakes up', async () => {
    const Root = defineComponent({
      render: () => h('main', [
        h(Tooltip, { text: 'Hint' }, { default: () => h('button', 'i') }),
        h(ToastViewport),
        h(Dialog, { open: false, title: 'A' }),
        h(Menu, { items: [{ label: 'Edit' }] }, { trigger: ({ props }: { props: Record<string, unknown> }) => h('button', props, 'More') }),
        h(Popover, null, { trigger: ({ props }: { props: Record<string, unknown> }) => h('button', props, 'Open') }),
        h(Select, { 'options': [{ value: 1, label: 'One' }], 'aria-label': 'Pick' }),
        h(Combobox, { 'options': [], 'aria-label': 'Find' }),
      ]),
    })
    const server = createSSRApp(Root)
    install(server, { preset: false })
    const html = await withoutPage(() => renderToString(server))
    expect(html).toContain('role="tooltip"')

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.append(container)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const client = createSSRApp(Root)
    install(client, { preset: false })
    client.mount(container)
    await nextTick()

    expect([...warn.mock.calls, ...error.mock.calls].flat().join('\n')).not.toMatch(/[Hh]ydration/)
    expect(container.querySelector('[role="tooltip"]')).toBeNull()
    expect(document.querySelector('body > [role="tooltip"]')).not.toBeNull()
    expect(document.querySelector('body > .m-toast')).not.toBeNull()
    client.unmount()
    container.remove()
    warn.mockRestore()
    error.mockRestore()
  })

  it('puts the attributes of the parent on the layer of a dialog and of the toasts', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const server = createSSRApp(defineComponent({
      render: () => h('main', [
        h(Dialog, { 'open': true, 'title': 'A', 'data-v-parent': '' }),
        h(ToastViewport, { 'data-v-parent': '' }),
      ]),
    }))
    install(server, { preset: false })
    const html = await withoutPage(() => renderToString(server))
    expect(warn.mock.calls.flat().join('\n')).not.toMatch(/Extraneous/)
    expect(html).toMatch(/<div[^>]*data-scope="dialog"[^>]*data-part="root"[^>]*data-v-parent/)
    expect(html).toMatch(/<ol[^>]*data-scope="toast"[^>]*data-part="root"[^>]*data-v-parent/)
    warn.mockRestore()
  })
})

describe('without a page', () => {
  it('renders the shell on the server', async () => {
    const app = createSSRApp(defineComponent({ render: () => h(AppShell, { reveal: 'scroll' }, { default: () => 'Body' }) }))
    install(app, { preset: false })
    const html = await withoutPage(() => renderToString(app))
    expect(html).toContain('Body')
  })

  it('opens layers without touching the page', async () => {
    await withoutPage(() => {
      const scope = effectScope()
      scope.run(() => {
        const open = ref(true)
        useFocusTrap(ref(null), open)
        useScrollLock(open)
        useDismiss(open, () => [], () => undefined)
        useFloating(ref(null), ref(null), open)
      })
      scope.stop()
    })
  })

  it('keeps a virtual list still until the page wakes up', async () => {
    await withoutPage(async () => {
      const scope = effectScope()
      const state = scope.run(() => useVirtual({ enabled: () => true, count: () => 100, scroller: () => undefined, list: () => undefined, estimate: 40 }))
      await nextTick()
      await nextTick()
      expect(state?.range.value).toEqual({ start: 0, end: 13 })
      scope.stop()
    })
  })

  it('changes the theme, the mode and the language without touching the page', async () => {
    const change = vi.fn()
    let locale!: ReturnType<typeof useLocale>
    const app = createSSRApp(defineComponent({
      setup: () => {
        locale = useLocale()
        return () => h('p')
      },
    }))
    await withoutPage(async () => {
      install(app, { preset: false })
      applyPreset(createTheme(presets.material, {}))
      const color = useColorMode()
      color.set('dark')
      expect(color.mode.value).toBe('dark')
      color.set('system')
      expect(color.resolved()).toBe('light')
      withViewTransition(change)
      await renderToString(app)
      await locale.set('ru')
    })
    expect(change).toHaveBeenCalledOnce()
    expect(locale.code.value).toBe('ru')
  })
})
