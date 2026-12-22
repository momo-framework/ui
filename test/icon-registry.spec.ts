import { getIconData, iconToSVG } from '@iconify/utils'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { Calendar, CONFIG, createConfig, createIconStore, Dialog, Icon, lookupIcon, registerIconCollection, remoteState, resetIconRegistry, Select } from '../src/index.ts'
import type { MomoUIOptions } from '../src/index.ts'
import { loadRemoteIcon } from '../src/icons/registry.ts'
import { parseSvg } from '../src/icons/resolve.ts'
import { camelIndex, usesOf } from '../scripts/icon-uses.mjs'

const API = 'https://icons.test'
const SVG = '<svg viewBox="0 0 24 24"><path d="M1 1"/></svg>'
const settle = () => new Promise(resolve => setTimeout(resolve, 0))
const provided = (icons: MomoUIOptions['icons']) => ({ provide: { [CONFIG as symbol]: createConfig({ icons }) } })

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  resetIconRegistry()
})

describe('icon collections', () => {
  it('draws an icon already on the page once its collection comes, takes a replacement and a reset', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Icon, { props: { name: 'test:foo' } })
    expect(wrapper.element.tagName.toLowerCase()).toBe('span')
    registerIconCollection('test', { foo: { body: '<rect/>' } })
    await nextTick()
    expect(wrapper.html()).toContain('<rect>')
    registerIconCollection('test', { foo: { body: '<circle/>' } })
    await nextTick()
    expect(wrapper.html()).toContain('<circle>')
    resetIconRegistry()
    await nextTick()
    expect(wrapper.element.tagName.toLowerCase()).toBe('span')
    warn.mockRestore()
  })

  it('keeps the logo of each app apart, also over a reset of the shared registry', () => {
    const one = provided({ collections: { brand: { logo: { body: '<rect/>' } } } })
    const two = provided({ collections: { brand: { logo: { body: '<circle/>' } } } })
    resetIconRegistry()
    expect(mount(Icon, { props: { name: 'brand:logo' }, global: one }).html()).toContain('<rect>')
    expect(mount(Icon, { props: { name: 'brand:logo' }, global: two }).html()).toContain('<circle>')
    expect(lookupIcon('brand', 'logo')).toBeNull()
  })

  it('does not take a property of every object for an icon', () => {
    const store = createIconStore({ brand: { logo: { body: '<rect/>' } } })
    expect(lookupIcon('brand', 'constructor', store)).toBeNull()
  })

  it('turns and mirrors a shifted rectangle the way Iconify does, through nested aliases too', () => {
    const set = {
      prefix: 'set',
      icons: { base: { body: '<path d="T"/>', left: 2, top: 4, width: 32, height: 16 } },
      aliases: {
        quarter: { parent: 'base', rotate: 1 },
        half: { parent: 'base', rotate: 2 },
        back: { parent: 'base', rotate: 3 },
        mirror: { parent: 'base', hFlip: true },
        drop: { parent: 'base', vFlip: true },
        both: { parent: 'base', hFlip: true, vFlip: true },
        nested: { parent: 'quarter', hFlip: true, rotate: 2 },
        undone: { parent: 'mirror', hFlip: true, width: 40 },
      },
    }
    registerIconCollection('set', set)
    for (const name of [...Object.keys(set.icons), ...Object.keys(set.aliases)]) {
      const wanted = iconToSVG(getIconData(set, name)!, { height: 'none' })
      expect(lookupIcon('set', name), name).toEqual({ body: wanted.body, viewBox: wanted.attributes.viewBox })
    }
  })

  it('resolves an alias only when it is asked for', () => {
    const read = vi.fn((_: object, key: string) => ({ parent: 'base', key }))
    registerIconCollection('lazy', { icons: { base: { body: '<path/>' } }, aliases: new Proxy({}, { get: read as never }) })
    expect(read).not.toHaveBeenCalled()
    expect(lookupIcon('lazy', 'one')).toBe(lookupIcon('lazy', 'one'))
    expect(read).toHaveBeenCalledTimes(1)
  })
})

describe('icons of the system', () => {
  it('replaces the icons of Dialog, Select and Calendar from one map', () => {
    const mark = (at: string) => ({ body: `<path d="${at}"/>` })
    const global = provided({ system: { close: mark('CLOSE'), expand: mark('EXPAND'), previous: mark('PREVIOUS'), next: mark('NEXT') } })
    const dialog = mount(Dialog, { attachTo: document.body, props: { open: true, title: 'Visit' }, global })
    expect(document.querySelector('[role="dialog"]')!.innerHTML).toContain('CLOSE')
    dialog.unmount()
    expect(mount(Select, { props: { options: [] }, global }).html()).toContain('EXPAND')
    const calendar = mount(Calendar, { global }).html()
    expect(calendar).toContain('PREVIOUS')
    expect(calendar).toContain('NEXT')
  })
})

describe('an svg from outside', () => {
  it.each([
    ['double quotes', '<svg viewBox="0 0 16 16"><path d="M1 1"/></svg>', '0 0 16 16'],
    ['single quotes', '<svg viewBox=\'0 0 16 16\'><path d=\'M1 1\'/></svg>', '0 0 16 16'],
    ['sizes instead of a viewBox', '<svg width="20" height="10"><path d="M1 1"/></svg>', '0 0 20 10'],
    ['no size at all', '<svg><path d="M1 1"/></svg>', '0 0 24 24'],
    ['a gradient of its own', '<svg><path d="M1 1" fill="url(#a)"/></svg>', '0 0 24 24'],
  ])('reads %s', (_, svg, viewBox) => {
    expect(parseSvg(svg)).toMatchObject({ viewBox, body: expect.stringContaining('M1 1') })
  })

  it.each([
    ['a script', '<svg><script>alert(1)</script></svg>'],
    ['a handler', '<svg><path onload="alert(1)" d="M1 1"/></svg>'],
    ['html inside', '<svg><foreignObject><p>1</p></foreignObject></svg>'],
    ['a style', '<svg><path style="fill:red" d="M1 1"/></svg>'],
    ['a link outside', '<svg><use href="https://evil.test/a.svg#b"/></svg>'],
    ['a paint from outside', '<svg><path fill="url(https://evil.test/a)" d="M1 1"/></svg>'],
    ['a page', '<html><body>404</body></html>'],
  ])('refuses %s', (_, svg) => {
    expect(parseSvg(svg)).toBeNull()
  })

  it('reads nothing where there is no parser', () => {
    vi.stubGlobal('DOMParser', undefined)
    expect(parseSvg(SVG)).toBeNull()
  })
})

describe('icons from the network', () => {
  const answers = (...list: { ok: boolean, status?: number }[]) => {
    const fetcher = vi.fn()
    list.forEach(answer => fetcher.mockResolvedValueOnce({ status: 200, text: async () => SVG, ...answer }))
    vi.stubGlobal('fetch', fetcher)
    return fetcher
  }

  it('asks again for a failure after ten seconds and for an unknown name after five minutes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const fetcher = answers({ ok: false, status: 503 }, { ok: true }, { ok: false, status: 404 }, { ok: true })
    const icon = loadRemoteIcon(API, 'mdi', 'home')
    expect(remoteState(API, 'mdi', 'home')).toBe('waiting')
    await settle()
    expect(remoteState(API, 'mdi', 'home')).toBe('failed')
    loadRemoteIcon(API, 'mdi', 'home')
    expect(fetcher).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(11_000)
    expect(loadRemoteIcon(API, 'mdi', 'home')).toBe(icon)
    await settle()
    expect(remoteState(API, 'mdi', 'home')).toBe('ready')
    expect(icon.value?.body).toContain('M1 1')

    loadRemoteIcon(API, 'mdi', 'none')
    await settle()
    expect(remoteState(API, 'mdi', 'none')).toBe('missing')
    vi.advanceTimersByTime(60_000)
    loadRemoteIcon(API, 'mdi', 'none')
    expect(fetcher).toHaveBeenCalledTimes(3)
    vi.advanceTimersByTime(300_000)
    loadRemoteIcon(API, 'mdi', 'none')
    expect(fetcher).toHaveBeenCalledTimes(4)
  })

  it('names a wrong name before any request and marks a refused svg as missing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetcher = answers()
    loadRemoteIcon(API, 'mdi', '../../secret')
    expect(fetcher).not.toHaveBeenCalled()
    expect(remoteState(API, 'mdi', '../../secret')).toBe('missing')
    expect(warn.mock.calls.flat().join(' ')).toContain('is not an Iconify name')
    fetcher.mockResolvedValueOnce({ ok: true, text: async () => '<svg><script/></svg>' })
    const bad = loadRemoteIcon(API, 'mdi', 'bad')
    await settle()
    expect(bad.value).toBeNull()
    expect(remoteState(API, 'mdi', 'bad')).toBe('missing')
    expect(remoteState(API, 'mdi', 'never')).toBeNull()
    warn.mockRestore()
  })

  it('drops a late answer of a request made before a reset and leaves the new one alone', async () => {
    const waits: { resolve: (value: unknown) => void, reject: (error: Error) => void, signal: AbortSignal }[] = []
    vi.stubGlobal('fetch', vi.fn((_: string, { signal }: { signal: AbortSignal }) => new Promise((resolve, reject) => waits.push({ resolve, reject, signal }))))
    const before = loadRemoteIcon(API, 'mdi', 'home')
    loadRemoteIcon(API, 'mdi', 'away')
    resetIconRegistry()
    expect(waits[0]!.signal.aborted).toBe(true)
    loadRemoteIcon(API, 'mdi', 'home')
    waits[0]!.resolve({ ok: true, text: async () => SVG })
    waits[1]!.reject(new Error('aborted'))
    await settle()
    expect(before.value).toBeNull()
    expect(remoteState(API, 'mdi', 'home')).toBe('waiting')
  })

  it('keeps at most 256 answers', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    for (let at = 0; at < 260; at++) {
      loadRemoteIcon(API, 'mdi', `i${at}`)
    }
    expect(remoteState(API, 'mdi', 'i0')).toBeNull()
    expect(remoteState(API, 'mdi', 'i259')).toBe('waiting')
  })
})

describe('the icon generator', () => {
  it('names both icons that give one key', () => {
    expect(camelIndex(['arrow-a1', 'arrow-a-1', 'x']).clashes).toEqual(['arrow-a1 and arrow-a-1 are both arrowA1'])
  })

  it('finds a name, a string key and a destructured one, and reports a key of run time with its line', () => {
    const { used, dynamic } = usesOf('a.ts', 'ICON.x\nICON[\'check\']\nconst { plus, minus: less } = ICON\nICON[name]\nconst { [key]: any } = ICON')
    expect([...used].sort()).toEqual(['check', 'minus', 'plus', 'x'])
    expect(dynamic).toEqual(['a.ts:4', 'a.ts:5'])
  })
})
