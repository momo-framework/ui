import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, ref } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { current } from '../src/config.ts'
import { applyPreset, createConfig, createTranslator, directionOf, fromVueI18n, install, nameOf, registerMessages, tokens, usePart } from '../src/index.ts'

afterEach(() => {
  document.documentElement.removeAttribute('dir')
})

describe('install', () => {
  it('takes the direction, a theme and a preset applied before it', () => {
    const app = createApp({ render: () => null })
    install(app, { dir: 'rtl', theme: { density: 'compact' } })
    expect(document.documentElement.dir).toBe('rtl')
    expect(current.preset.options.density).toBe('compact')

    const before = createTheme(presets.material, { density: 'spacious' })
    install(createApp({ render: () => null }), { preset: false, current: before, css: { dark: 'none' } })
    expect(current.preset).toBe(before)
    expect(current.css).toEqual({ dark: 'none' })
    install(createApp({ render: () => null }), { preset: false, current: before })
    expect(current.css).toEqual({})
  })

  it('refuses a prefix the styles do not read, however the preset comes', () => {
    const css = { prefix: 'x' } as object
    const before = createTheme(presets.material, {})
    expect(() => install(createApp({ render: () => null }), { css })).toThrow('css.prefix is "x"')
    expect(() => install(createApp({ render: () => null }), { preset: false, current: before, css })).toThrow('read --m-*')
    expect(() => applyPreset(before, css)).toThrow('css.prefix')
    expect(() => applyPreset(before, { prefix: 'm' } as object)).not.toThrow()
  })

  it('keeps its own words when the i18n of the app is turned off', () => {
    const app = createApp({ render: () => null })
    app.config.globalProperties.$i18n = { locale: 'ru', availableLocales: ['ru'], t: () => 'from app' } as never
    expect(install(app, { i18n: false, preset: false }).i18n.t('close')).toBe('Close')
  })
})

describe('createConfig', () => {
  it('takes the motion of overlays like install does', () => {
    const own = { dialog: 'fade' as const }

    expect(createConfig().motion).toEqual({})
    expect(createConfig({ motion: false }).motion).toBe(false)
    expect(createConfig({ unstyled: true }).motion).toBe(false)
    expect(createConfig({ motion: { overlays: false } }).motion).toBe(false)
    expect(createConfig({ motion: { overlays: own } }).motion).toEqual(own)
  })
})

describe('words', () => {
  it('knows the direction and the name of a language', () => {
    expect(directionOf('AR-eg')).toBe('rtl')
    expect(directionOf('hy')).toBe('ltr')
    expect(nameOf('hy')).toBe('Հայերեն')
    expect(nameOf('!!')).toBe('!!')
  })

  it('fills the params it has and leaves the rest', () => {
    const t = createTranslator()
    expect(t.t('range', { from: 1 })).toBe('1-{to} of {total}')
    expect(() => t.setLocale('xx')).toThrow('no messages for "xx"')
    registerMessages('xx', { momo: { close: 'Shut' } } as never)
    t.setLocale('xx')
    expect(t.t('close')).toBe('Shut')
    expect(t.t('cancel')).toBe('Cancel')
  })

  it('works with legacy vue-i18n, its own setLocale and its own words', async () => {
    const merge = vi.fn()
    const legacy = { locale: 'en', availableLocales: ['en', 'de'], te: (key: string, code?: string) => code === 'en', mergeLocaleMessage: merge, t: (key: string) => key }
    const translator = fromVueI18n(legacy)
    expect(merge).not.toHaveBeenCalled()
    expect(translator.locale.value).toBe('en')
    translator.locale.value = 'de'
    expect(legacy.locale).toBe('de')
    await translator.setLocale('en')
    expect(legacy.locale).toBe('en')
    expect(translator.locales.value).toEqual(['en', 'de'])

    const setLocale = vi.fn(async () => undefined)
    const modern = { locale: ref('en'), availableLocales: ['en'], t: (key: string) => key, setLocale }
    const own = fromVueI18n(modern)
    await own.setLocale('en')
    expect(setLocale).toHaveBeenCalledWith('en')
    own.locale.value = 'ru'
    expect(modern.locale.value).toBe('ru')
  })
})

describe('pass-through', () => {
  const Probe = defineComponent({
    props: { pt: Object, unstyled: Boolean },
    setup: (props) => {
      const part = usePart('probe', props)
      return () => h('div', part('root', { on: true, off: false }))
    },
  })

  const render = (ptOptions: object, pt: object) => mount(Probe, {
    props: { pt },
    global: { plugins: [{ install: app => install(app, { preset: false, ptOptions, pt: { probe: { root: { 'class': 'global', 'data-global': '' } } } }) }] },
  }).find('div')

  it('replaces sections or attributes when asked', () => {
    const replaced = render({ mergeSections: false }, { root: 'local' })
    expect(replaced.classes()).toEqual(['m-probe', 'local'])
    expect(replaced.attributes('data-global')).toBeUndefined()

    const flat = render({ mergeProps: false }, { root: () => undefined })
    expect(flat.classes()).toEqual(['global'])
    expect(flat.attributes('data-on')).toBe('')
    expect(flat.attributes('data-off')).toBeUndefined()
  })
})

describe('tokens', () => {
  it('walks nested groups and skips empty values', () => {
    expect(tokens('tag', { color: { bg: '#fff', fg: undefined } } as never)).toEqual({ '--m-tag-color-bg': '#fff' })
  })
})

describe('reactivity of install', () => {
  it('follows the language of the kit on the page', async () => {
    const app = createApp({ render: () => null })
    const config = install(app, { preset: false })
    config.i18n.setLocale('ru')
    await nextTick()
    expect(document.documentElement.lang).toBe('ru')
    config.i18n.setLocale('en')
  })
})
