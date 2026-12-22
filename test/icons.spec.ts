import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { CONFIG, createConfig, ICON, Icon, install, isIconProp, LUCIDE, lookupIcon, Menu, NavList, normalizeIcon, parseIconName, registerIconCollection, resetIconRegistry, SegmentedControl } from '../src/index.ts'
import type { MomoUIOptions } from '../src/index.ts'
import { loadRemoteIcon } from '../src/icons/registry.ts'
import { parseSvg } from '../src/icons/resolve.ts'

const kitConfig = (icons: MomoUIOptions['icons'] = {}) => {
  const config = createConfig({ icons })
  registerIconCollection('lucide', LUCIDE, config.icons.store)
  return config
}

const withIcons = (icons: MomoUIOptions['icons']) => ({ global: { provide: { [CONFIG as symbol]: kitConfig(icons) } } })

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
    expect(parseSvg('<svg viewBox="0 0 24 24"><path d="M1 1"/></svg>')).toEqual({ viewBox: '0 0 24 24', body: '<path d="M1 1"></path>' })
    expect(parseSvg('<p>not found</p>')).toBeNull()
  })
})

describe('the icon registry', () => {
  it('knows the glyphs of the kit under lucide once install or the app registers them', () => {
    expect(lookupIcon('lucide', 'chevron-down')).toBeNull()
    const config = kitConfig()
    expect(lookupIcon('lucide', 'chevron-down', config.icons.store)).toEqual(ICON.chevronDown)
    expect(lookupIcon('lucide', 'stethoscope', config.icons.store)).toBeNull()
    expect(lookupIcon('acme', 'logo')).toBeNull()
  })

  it('takes a collection of its own and lets it cover a built-in name', () => {
    registerIconCollection('lucide', { x: { body: '<rect/>' } })
    registerIconCollection('lucide', { stethoscope: { body: '<circle/>', viewBox: '0 0 16 16' } })
    expect(lookupIcon('lucide', 'x')).toEqual({ body: '<rect/>', viewBox: '0 0 24 24' })
    expect(lookupIcon('lucide', 'stethoscope')?.viewBox).toBe('0 0 16 16')
  })

  it('takes a whole Iconify set with its sizes and its aliases', () => {
    registerIconCollection('set', {
      prefix: 'set',
      width: 16,
      height: 16,
      icons: { trash: { body: '<path d="T"/>' }, wide: { body: '<rect/>', width: 32 } },
      aliases: {
        'trash-2': { parent: 'trash' },
        'trash-mirror': { parent: 'trash-2', hFlip: true },
        'trash-down': { parent: 'trash', vFlip: true, rotate: 1 },
        'trash-big': { parent: 'trash', width: 20, height: 20 },
        'lost': { parent: 'missing' },
        'loop-a': { parent: 'loop-b' },
        'loop-b': { parent: 'loop-a' },
      },
    })
    expect(lookupIcon('set', 'trash')).toEqual({ body: '<path d="T"/>', viewBox: '0 0 16 16' })
    expect(lookupIcon('set', 'wide')?.viewBox).toBe('0 0 32 16')
    expect(lookupIcon('set', 'trash-2')).toEqual(lookupIcon('set', 'trash'))
    expect(lookupIcon('set', 'trash-mirror')?.body).toBe('<g transform="translate(16 0) scale(-1 1)"><path d="T"/></g>')
    expect(lookupIcon('set', 'trash-down')?.body).toBe('<g transform="rotate(90 8 8) translate(0 16) scale(1 -1)"><path d="T"/></g>')
    expect(lookupIcon('set', 'trash-big')?.viewBox).toBe('0 0 20 20')
    expect(lookupIcon('set', 'lost')).toBeNull()
    expect(lookupIcon('set', 'loop-a')).toBeNull()

    registerIconCollection('bare', { prefix: 'bare', icons: { dot: { body: '<circle/>' } }, aliases: { 'dot-flip': { parent: 'dot', hFlip: true } } })
    expect(lookupIcon('bare', 'dot')?.viewBox).toBe('0 0 24 24')
    registerIconCollection('plain', { icons: { ring: { body: '<circle/>' } } })
    expect(lookupIcon('plain', 'ring')?.body).toBe('<circle/>')
    expect(lookupIcon('bare', 'dot-flip')?.body).toBe('<g transform="translate(24 0) scale(-1 1)"><circle/></g>')
  })

  it('registers the collections given to install', () => {
    const app = { provide: vi.fn(), config: { globalProperties: {} }, directive: vi.fn(), component: vi.fn() }
    const config = install(app as never, { preset: false, motion: false, icons: { collections: { acme: { logo: { body: '<rect/>' } } } } })
    expect(lookupIcon('acme', 'logo', config.icons.store)?.body).toBe('<rect/>')
    expect(lookupIcon('lucide', 'x', config.icons.store)).toEqual(ICON.x)
    expect(lookupIcon('acme', 'logo')).toBeNull()
  })

  it('asks the network once for a name and keeps a failed answer empty', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: false, status: 404 }).mockRejectedValueOnce(new Error('offline'))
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
    expect(mount(Icon, { props: { name: 'lucide:check' }, ...withIcons({}) }).html()).toBe(byData.html())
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
    const global = { components: { NuxtIcon: Bridge }, provide: { [CONFIG as symbol]: createConfig({ icons: { bridge: 'NuxtIcon', collections: { brand: { logo: { body: '<rect/>' } } } } }) } }
    const named = mount(Icon, { props: { name: 'lucide:check' }, global })
    expect(named.attributes('data-bridge')).toBe('lucide:check')
    expect(mount(Icon, { props: { name: 'brand:logo' }, global }).html()).toContain('<rect>')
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
    const wrapper = mount(Icon, { props: { name: 'mdi:home' }, ...withIcons({ fallbackToApi: true, apiEndpoint: 'https://icons.test/' }) })
    expect(wrapper.element.tagName.toLowerCase()).toBe('span')
    expect(fetcher).toHaveBeenCalledWith('https://icons.test/mdi/home.svg', expect.objectContaining({ signal: expect.any(AbortSignal) }))
    await flush()
    expect(wrapper.html()).toContain('M1 1')
  })

  it('leaves an unknown name empty when the fallback is off or the name has no prefix', () => {
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(mount(Icon, { props: { name: 'mdi:home' }, ...withIcons({ fallbackToApi: false }) }).element.tagName.toLowerCase()).toBe('span')
    mount(Icon, { props: { name: 'mdi:home' } })
    expect(mount(Icon, { props: { name: 'house' } }).element.tagName.toLowerCase()).toBe('span')
    expect(fetcher).not.toHaveBeenCalled()
    expect(warned.mock.calls.filter(([text]) => String(text).includes('"mdi:home" is not registered'))).toHaveLength(1)
    expect(warned.mock.calls.some(([text]) => String(text).includes('Icon name "house" has no collection'))).toBe(true)
    warned.mockRestore()
  })
})

describe('icons of items', () => {
  const Own = defineComponent({ render: () => h('svg', { class: 'own' }) })

  it('takes a name, data or a component in navigation, menus and segments', async () => {
    const global = withIcons({}).global
    const nav = mount(NavList, { global, props: { items: [{ label: 'Calls', href: '#', icon: 'lucide:check' }, { label: 'Lines', href: '#', icon: ICON.x }, { label: 'Own', href: '#', icon: Own }] } })
    expect(nav.findAll('[data-part="icon"] svg.m-icon')).toHaveLength(3)
    expect(nav.find('svg.own').attributes('aria-hidden')).toBe('true')

    const segments = mount(SegmentedControl, { global, props: { modelValue: 'a', options: [{ value: 'a', label: 'A', icon: 'lucide:check' }, { value: 'b', label: 'B', icon: Own }] } })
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
