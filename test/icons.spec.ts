import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { CONFIG, createConfig, ICON, Icon, install, isIconProp, lookupIcon, Menu, NavList, normalizeIcon, parseIconName, registerIconCollection, resetIconRegistry, SegmentedControl } from '../src/index.ts'
import type { MomoUIOptions } from '../src/index.ts'
import { loadRemoteIcon } from '../src/icons/registry.ts'
import { parseSvg } from '../src/icons/resolve.ts'

const withIcons = (icons: MomoUIOptions['icons']) => ({ global: { provide: { [CONFIG as symbol]: createConfig({ icons }) } } })

const flush = async () => {
  for (let index = 0; index < 4; index++) {
    await Promise.resolve()
  }
  await nextTick()
}

afterEach(() => {
  vi.unstubAllGlobals()
  resetIconRegistry()
})

describe('icon names and data', () => {
  it('splits a prefixed name and refuses half of one', () => {
    expect(parseIconName('lucide:phone-incoming')).toEqual(['lucide', 'phone-incoming'])
    expect(parseIconName('phone')).toBeNull()
    expect(parseIconName(':phone')).toBeNull()
    expect(parseIconName('lucide:')).toBeNull()
  })

  it('turns the Iconify shape into a viewBox and keeps one as it is', () => {
    expect(normalizeIcon({ body: '<path/>' })).toEqual({ body: '<path/>', viewBox: '0 0 24 24' })
    expect(normalizeIcon({ body: '<path/>', width: 16, height: 12, left: 2, top: 1 })).toEqual({ body: '<path/>', viewBox: '2 1 16 12' })
    expect(normalizeIcon({ body: '<path/>', viewBox: '0 0 32 32' })).toEqual({ body: '<path/>', viewBox: '0 0 32 32' })
  })

  it('tells names and data from components', () => {
    expect(isIconProp('lucide:x')).toBe(true)
    expect(isIconProp(ICON.x)).toBe(true)
    expect(isIconProp(defineComponent({ render: () => h('svg') }))).toBe(false)
  })

  it('reads the body and viewBox of an svg and nothing from anything else', () => {
    expect(parseSvg('<svg viewBox="0 0 24 24"><path d="M1 1"/></svg>')).toEqual({ viewBox: '0 0 24 24', body: '<path d="M1 1"/>' })
    expect(parseSvg('<p>not found</p>')).toBeNull()
  })
})

describe('the icon registry', () => {
  it('knows the glyphs of the kit under lucide without being told', () => {
    expect(lookupIcon('lucide', 'chevron-down')).toBe(ICON.chevronDown)
    expect(lookupIcon('lucide', 'stethoscope')).toBeNull()
    expect(lookupIcon('acme', 'logo')).toBeNull()
  })

  it('takes a collection of its own and lets it cover a built-in name', () => {
    registerIconCollection('lucide', { x: { body: '<rect/>' } })
    registerIconCollection('lucide', { stethoscope: { body: '<circle/>', viewBox: '0 0 16 16' } })
    expect(lookupIcon('lucide', 'x')).toEqual({ body: '<rect/>', viewBox: '0 0 24 24' })
    expect(lookupIcon('lucide', 'stethoscope')?.viewBox).toBe('0 0 16 16')
  })

  it('registers the collections given to install', () => {
    const app = { provide: vi.fn(), config: { globalProperties: {} }, directive: vi.fn(), component: vi.fn() }
    install(app as never, { preset: false, motion: false, icons: { collections: { acme: { logo: { body: '<rect/>' } } } } })
    expect(lookupIcon('acme', 'logo')?.body).toBe('<rect/>')
  })

  it('asks the network once for a name and keeps a failed answer empty', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: false }).mockRejectedValueOnce(new Error('offline'))
    vi.stubGlobal('fetch', fetcher)
    const missing = loadRemoteIcon('https://icons.test', 'mdi', 'none')
    expect(loadRemoteIcon('https://icons.test', 'mdi', 'none')).toBe(missing)
    await flush()
    expect(missing.value).toBeNull()
    const offline = loadRemoteIcon('https://icons.test', 'mdi', 'away')
    await flush()
    expect(offline.value).toBeNull()
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('stays quiet where there is no fetch', () => {
    vi.stubGlobal('fetch', undefined)
    expect(loadRemoteIcon('https://icons.test', 'mdi', 'home').value).toBeNull()
  })
})

describe('Icon', () => {
  it('draws a glyph of the kit inline from its data or its name', () => {
    const byData = mount(Icon, { props: { name: ICON.check } })
    expect(byData.element.tagName.toLowerCase()).toBe('svg')
    expect(byData.classes()).toContain('m-icon')
    expect(byData.attributes('viewBox')).toBe('0 0 24 24')
    expect(byData.html()).toContain('<path')
    expect(mount(Icon, { props: { name: 'lucide:check' } }).html()).toBe(byData.html())
  })

  it('maps the Iconify shape onto a viewBox', () => {
    const wrapper = mount(Icon, { props: { name: { body: '<path d="M0 0"/>', width: 16, height: 16 } } })
    expect(wrapper.attributes('viewBox')).toBe('0 0 16 16')
  })

  it('spins on request', () => {
    expect(mount(Icon, { props: { name: ICON.check, spin: true } }).attributes('data-spin')).toBe('')
    expect(mount(Icon, { props: { name: ICON.check } }).attributes('data-spin')).toBeUndefined()
    expect(mount(Icon, { props: { name: 'home', spin: true } }).attributes('data-spin')).toBe('')
  })

  it('hands every name to the bridge and keeps data for itself', () => {
    const Bridge = defineComponent({ props: { name: { type: String, required: true }, mode: { type: String, required: true } }, setup: props => () => h('i', { 'data-bridge': props.name, 'data-mode': props.mode }) })
    const global = { components: { NuxtIcon: Bridge }, provide: { [CONFIG as symbol]: createConfig({ icons: { bridge: 'NuxtIcon' } }) } }
    const named = mount(Icon, { props: { name: 'lucide:check' }, global })
    expect(named.attributes('data-bridge')).toBe('lucide:check')
    expect(named.attributes('data-mode')).toBe('svg')
    expect(named.classes()).toContain('m-icon')
    expect(named.attributes('data-spin')).toBeUndefined()
    expect(mount(Icon, { props: { name: 'lucide:check', spin: true }, global }).attributes('data-spin')).toBe('')
    expect(mount(Icon, { props: { name: ICON.check }, global }).element.tagName.toLowerCase()).toBe('svg')
  })

  it('falls back to the registry when the bridge is not registered', () => {
    const wrapper = mount(Icon, { props: { name: 'lucide:check' }, ...withIcons({ bridge: 'Missing' }) })
    expect(wrapper.element.tagName.toLowerCase()).toBe('svg')
  })

  it('fetches an unknown name from the Iconify API and draws the answer', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, text: async () => '<svg viewBox="0 0 24 24"><path d="M1 1"/></svg>' })
    vi.stubGlobal('fetch', fetcher)
    const wrapper = mount(Icon, { props: { name: 'mdi:home' }, ...withIcons({ apiEndpoint: 'https://icons.test/' }) })
    expect(wrapper.element.tagName.toLowerCase()).toBe('span')
    expect(fetcher).toHaveBeenCalledWith('https://icons.test/mdi/home.svg')
    await flush()
    expect(wrapper.html()).toContain('M1 1')
  })

  it('leaves an unknown name empty when the fallback is off or the name has no prefix', () => {
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    expect(mount(Icon, { props: { name: 'mdi:home' }, ...withIcons({ fallbackToApi: false }) }).element.tagName.toLowerCase()).toBe('span')
    expect(mount(Icon, { props: { name: 'home' } }).element.tagName.toLowerCase()).toBe('span')
    expect(fetcher).not.toHaveBeenCalled()
  })
})

describe('icons of items', () => {
  const Own = defineComponent({ render: () => h('svg', { class: 'own' }) })

  it('takes a name, data or a component in navigation, menus and segments', async () => {
    const nav = mount(NavList, { props: { items: [{ label: 'Calls', href: '#', icon: 'lucide:check' }, { label: 'Lines', href: '#', icon: ICON.x }, { label: 'Own', href: '#', icon: Own }] } })
    expect(nav.findAll('[data-part="icon"] svg.m-icon')).toHaveLength(3)
    expect(nav.find('svg.own').attributes('aria-hidden')).toBe('true')

    const segments = mount(SegmentedControl, { props: { modelValue: 'a', options: [{ value: 'a', label: 'A', icon: 'lucide:check' }, { value: 'b', label: 'B', icon: Own }] } })
    expect(segments.findAll('svg.m-icon')).toHaveLength(2)

    const menu = mount(Menu, {
      attachTo: document.body,
      props: { items: [{ label: 'Edit', icon: Own }] },
      slots: { trigger: '<template #trigger="{ props }"><button id="open" v-bind="props">More</button></template>' },
    })
    await menu.find('#open').trigger('click')
    await nextTick()
    expect(document.querySelector('[data-scope="menu"][data-part="icon"] svg.own')).not.toBeNull()
    menu.unmount()
  })
})
