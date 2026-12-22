import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import type { Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { DataTable, Dialog, install, Select, ThemeScope, Tree, useFloating, useFocusTrap, usePart, vRipple, withViewTransition } from '../src/index.ts'
import type { MomoUIOptions } from '../src/index.ts'

const settle = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 20))
}

const kit = (options: MomoUIOptions) => ({ plugins: [{ install: (app: Parameters<typeof install>[0]) => void install(app, { preset: false, ...options }) }] })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('pass-through next to own attributes', () => {
  const Probe = defineComponent({
    props: { pt: Object, unstyled: Boolean },
    setup: (props) => {
      const part = usePart('probe', props)
      return () => h('div', part('root', {}, { 'class': 'own', 'data-own': '' }))
    },
  })
  const classes = (ptOptions: MomoUIOptions['ptOptions'], pt?: object) => mount(Probe, { props: { pt }, global: kit({ ptOptions, pt: { probe: { root: 'global' } } }) }).classes()

  it('merges or replaces by the options, whether or not the instance has a part', () => {
    expect(classes({}, { root: 'local' })).toEqual(['m-probe', 'own', 'global', 'local'])
    expect(classes({}, { root: () => undefined })).toEqual(['m-probe', 'own', 'global'])
    expect(classes({ mergeProps: false })).toEqual(['global'])
    expect(classes({ mergeProps: false, mergeSections: false })).toEqual(['global'])
    expect(classes({ mergeProps: false, mergeSections: false }, { root: 'local' })).toEqual(['m-probe', 'own', 'local'])
  })
})

describe('a pass-through function of the app', () => {
  const calls = (ptOptions: MomoUIOptions['ptOptions'], pt?: object) => {
    const shared = vi.fn(() => ({ 'data-shared': '' }))
    const Probe = defineComponent({
      props: { pt: Object, unstyled: Boolean },
      setup: (props) => {
        const part = usePart('probe', props)
        return () => h('div', part('root'))
      },
    })
    mount(Probe, { props: { pt }, global: kit({ ptOptions, pt: { probe: { root: shared } } }) })
    return shared.mock.calls.length
  }

  it('runs only when its answer is used', () => {
    const modes = [{}, { mergeProps: false }, { mergeSections: false }, { mergeSections: false, mergeProps: false }]
    expect(modes.map(mode => calls(mode, { root: 'local' }))).toEqual([1, 1, 0, 0])
    expect(modes.map(mode => calls(mode))).toEqual([1, 1, 1, 1])
  })
})

describe('an overlay inside ThemeScope', () => {
  it('carries the theme and the direction of the nearest scopes to the body', async () => {
    const wrapper = mount(defineComponent(() => () => h(ThemeScope, { dir: 'rtl', scheme: 'dark' }, () => h(ThemeScope, { density: 'compact' }, () => h(Dialog, { open: true, title: 'Visit' })))), { attachTo: document.body, global: kit({ motion: false }) })
    await settle()
    const dialog = document.querySelector<HTMLElement>('[data-scope="dialog"][data-part="root"]')!
    expect(dialog.closest('[data-momo-theme]')?.getAttribute('dir')).toBe('rtl')
    expect(dialog.closest<HTMLElement>('[data-momo-theme]')?.dataset.theme).toBe('dark')
    wrapper.unmount()
  })
})

describe('late answers', () => {
  it('leaves a Tree node closed when its children come after the close', async () => {
    let answer!: (nodes: { id: string, label: string }[]) => void
    const wrapper: ReturnType<typeof mount> = mount(Tree as Component, { props: { 'expanded': [], 'onUpdate:expanded': (expanded: string[]) => wrapper.setProps({ expanded }), 'nodes': [{ id: 'a', label: 'A', lazy: true }], 'load': () => new Promise(resolve => (answer = resolve)) } })
    const node = () => wrapper.get('[data-node-id="a"]')
    await node().trigger('click')
    const late = answer
    await node().trigger('click')
    late([{ id: 'late', label: 'Late' }])
    await flushPromises()
    await node().trigger('click')
    expect(wrapper.find('[data-node-id="late"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('does not measure an overlay that closed before the frame', async () => {
    vi.stubGlobal('CSS', { supports: () => true })
    const frames: (() => void)[] = []
    vi.stubGlobal('requestAnimationFrame', (frame: () => void) => frames.push(frame))
    const anchor = document.body.appendChild(document.createElement('button'))
    const floating = ref<HTMLElement>(document.body.appendChild(document.createElement('div')))
    const measured = vi.spyOn(anchor, 'getBoundingClientRect')
    const wrapper = mount(defineComponent({ setup: () => {
      useFloating(ref(anchor), floating, ref(true))
      return () => null
    } }))
    await nextTick()
    expect(frames.length).toBeGreaterThan(0)
    Object.assign(floating, { value: null })
    measured.mockClear()
    frames.forEach(frame => frame())
    expect(measured).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})

describe('the search of Select', () => {
  it('moves the active option while the list is open', async () => {
    const wrapper = mount(Select as Component, { attachTo: document.body, props: { options: [{ value: 'a', label: 'Anna' }, { value: 'b', label: 'Boris' }], searchable: true }, global: kit({ motion: false }) })
    await wrapper.get('button').trigger('click')
    await settle()
    const search = document.querySelector<HTMLInputElement>('[data-scope="select"] input')!
    search.value = 'bor'
    search.dispatchEvent(new Event('input'))
    await settle()
    expect([...document.querySelectorAll('[role="option"]')].map(option => option.textContent?.trim())).toEqual(['Boris'])
    wrapper.unmount()
  })
})

describe('a picked row of DataTable', () => {
  it('stays where it is when it has left the rows before the second press', async () => {
    const wrapper = mount(DataTable as Component, { props: { rows: [{ id: 1 }, { id: 2 }, { id: 3 }], columns: [{ key: 'id', label: 'Id' }], rowKey: 'id', reorderable: true } })
    const grip = (key: number) => wrapper.get(`[data-part="grip"][data-key="${key}"]`)
    await grip(1).trigger('click')
    await wrapper.setProps({ rows: [{ id: 2 }, { id: 3 }] })
    await grip(3).trigger('click')
    expect(wrapper.emitted('reorder')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('the focus after a trap', () => {
  it('skips neighbours with nothing to focus', async () => {
    document.body.innerHTML = '<section><button id="gone">Open</button><p>Text</p></section><button id="near">Near</button>'
    const opener = document.getElementById('gone')!
    opener.focus()
    const active = ref(false)
    const box = ref<HTMLElement>()
    const wrapper = mount(defineComponent({ setup: () => {
      useFocusTrap(box, active)
      return () => h('div', { ref: box, tabindex: -1 }, [h('button', 'Inside')])
    } }), { attachTo: document.body })
    active.value = true
    await settle()
    opener.remove()
    active.value = false
    await settle()
    expect(document.activeElement?.id).toBe('near')
    wrapper.unmount()
  })
})

describe('two view transitions in a row', () => {
  it('keeps the mark of the page until the last one ends', async () => {
    const ends: (() => void)[] = []
    Object.assign(document, { startViewTransition: (update: () => void) => {
      update()
      return { finished: new Promise<void>(resolve => ends.push(resolve)) }
    } })
    const both = [withViewTransition(() => {}), withViewTransition(() => {}, 'morph')]
    ends[0]!()
    await both[0]
    expect(document.documentElement.dataset.mTransition).toBe('morph')
    ends[1]!()
    await both[1]
    expect(document.documentElement.dataset.mTransition).toBeUndefined()
    Reflect.deleteProperty(document, 'startViewTransition')
  })
})

describe('the ripple of an app without motion', () => {
  it('is not drawn', () => {
    const Host = defineComponent({ directives: { ripple: vRipple }, render: () => null, template: '' })
    const wrapper = mount({ ...Host, render: undefined, template: '<button v-ripple style="--m-ripple: on">Go</button>' } as Component, { attachTo: document.body, global: kit({ motion: false }) })
    wrapper.element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    expect(wrapper.element.querySelector('.m-ripple')).toBeNull()
    wrapper.unmount()
  })
})

describe('a call on the server outside of a component', () => {
  it('gets settings of its own, so a request leaves nothing behind', async () => {
    vi.resetModules()
    vi.stubGlobal('document', undefined)
    const server = await import('../src/state/kit.ts')
    const { createConfig } = await import('../src/config.ts')
    server.bindConfig(createSSRApp({ render: () => null }), createConfig())
    expect(server.useConfig()).not.toBe(server.useConfig())
  })
})

describe('the styles of ThemeScope from the server', () => {
  it('keep their quotes, so the browser reads the rules before the page wakes up', async () => {
    const html = await renderToString(createSSRApp({ render: () => h(ThemeScope, { density: 'compact' }) }))
    expect(html).toMatch(/\[data-momo-theme="[^"]+"\]/)
    expect(html).not.toContain('&quot;')
  })
})
