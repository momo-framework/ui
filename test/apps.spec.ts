import { createTheme, presets } from '@momo-framework/themes'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import type { App, Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { Calendar, ConfirmDialog, install, Text, ThemeScope, ToastViewport, useColorMode, useConfig, useConfirm, useLocale, useTheme, useToast } from '../src/index.ts'
import type { MomoUIOptions } from '../src/index.ts'

const mounted: App[] = []
const page = document.documentElement

function start<T>(setup: () => T, options: MomoUIOptions | null = {}, view: () => unknown = () => null) {
  let given!: T
  const app = createApp(defineComponent({ setup: () => {
    given = setup()
    return view as () => never
  } }))
  const config = options ? install(app, { preset: false, motion: false, ...options }) : undefined
  app.mount(document.body.appendChild(document.createElement('div')))
  mounted.push(app)
  return { app, config, given }
}

const stop = (app: App) => {
  mounted.splice(mounted.indexOf(app), 1)
  app.unmount()
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})

afterEach(() => {
  mounted.splice(0).forEach(app => app.unmount())
  vi.useRealTimers()
  for (const name of ['lang', 'dir', 'data-theme', 'data-preset', 'data-m-reset']) {
    page.removeAttribute(name)
  }
})

describe('two apps on one page', () => {
  it('keep their toasts, their limit and their timers apart', () => {
    const [one, two] = [start(useToast).given, start(useToast).given]
    one.showAtMost(1)
    one.add({ title: 'One', duration: 1000 })
    two.add({ title: 'Two', duration: 1000 })
    two.add({ title: 'Three', duration: 1000 })
    expect([one.toasts.map(toast => toast.title), two.shown.value.map(toast => toast.title)]).toEqual([['One'], ['Two', 'Three']])
    stop(mounted[0]!)
    expect(one.toasts).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(2)
    vi.advanceTimersByTime(1000)
    expect(two.toasts).toHaveLength(0)
  })

  it('answer their own confirm dialog', async () => {
    const [one, two] = [start(useConfirm, {}, () => h(ConfirmDialog)), start(useConfirm, {}, () => h(ConfirmDialog))]
    const answers: unknown[] = []
    void one.given({ title: 'First?' }).then(answer => answers.push(['one', answer]))
    void two.given({ title: 'Second?' }).then(answer => answers.push(['two', answer]))
    await nextTick()
    expect(document.querySelectorAll('[role="alertdialog"]')).toHaveLength(2)
    stop(one.app)
    await nextTick()
    expect(answers).toEqual([['one', false]])
    ;[...document.querySelectorAll<HTMLElement>('[role="alertdialog"] button')].at(-1)!.click()
    await flushPromises()
    expect(answers).toEqual([['one', false], ['two', true]])
  })

  it('write the scheme to the source they were given', () => {
    const [a, b] = [vi.fn(), vi.fn()]
    const [one] = [a, b].map(set => start(useColorMode, { colorMode: { mode: ref('light'), set } }).given)
    one!.set('dark')
    expect(a).toHaveBeenCalledWith('dark')
    expect(b).not.toHaveBeenCalled()
  })

  it('have their own words, scheme and language without the plugin too', () => {
    const [one, two] = [start(() => ({ kit: useConfig(), color: useColorMode() }), null).given, start(() => ({ kit: useConfig(), color: useColorMode() }), null).given]
    void one.kit.i18n.setLocale('ru')
    one.color.set('dark')
    expect([one.kit.i18n.t('close'), two.kit.i18n.t('close'), two.color.mode.value]).toEqual(['Закрыть', 'Close', 'system'])
    const named = start(useConfig, { messages: { en: { momo: { close: 'Shut' } } } }).given
    expect([named.i18n.t('close'), named.i18n.t('cancel'), two.kit.i18n.t('close')]).toEqual(['Shut', 'Cancel', 'Close'])
    localStorage.clear()
  })

  it('leave the page as they found it', async () => {
    page.lang = 'fr'
    page.dataset.preset = 'own'
    const tokens = () => document.getElementById('momo-tokens')?.textContent
    const one = start(useTheme, { preset: presets.material, locale: 'ru' })
    const material = tokens()
    const two = start(useLocale, { preset: presets.aura, dir: 'rtl', reset: false })
    expect([page.lang, page.dir, page.dataset.preset, page.dataset.mReset]).toEqual(['en', 'rtl', 'aura', 'off'])
    await two.given.set('ru')
    expect([page.lang, page.dir]).toEqual(['ru', 'rtl'])
    one.given.set({ density: 'compact' })
    expect(page.dataset.preset).toBe('aura')
    stop(two.app)
    expect([page.lang, page.dir, page.dataset.preset, page.dataset.mReset]).toEqual(['ru', 'ltr', 'material', undefined])
    expect(tokens()).not.toBe(material)
    page.dir = 'rtl'
    stop(one.app)
    expect([page.lang, page.dir, page.dataset.preset, tokens()]).toEqual(['fr', 'rtl', 'own', undefined])
  })

  it('stop following the language once they are gone', async () => {
    const { app, config } = start(() => null, { locale: 'en' })
    stop(app)
    void config!.i18n.setLocale('ru')
    await nextTick()
    expect(page.getAttribute('lang')).toBeNull()
  })
})

describe('a call outside of a component', () => {
  it('reaches the app installed last, then the one before it', () => {
    const [one, two] = [start(useToast), start(useToast)]
    useToast().add({ title: 'From a store' })
    expect(two.given.toasts).toHaveLength(1)
    stop(two.app)
    useToast().add({ title: 'Again' })
    expect(one.given.toasts.map(toast => toast.title)).toEqual(['Again'])
    stop(one.app)
    expect(useConfig()).toBe(useConfig())
  })
})

describe('toasts', () => {
  it('go from a limit of 1000 to 3 in one pass', () => {
    const toast = start(useToast).given
    toast.showAtMost(1000)
    for (let id = 0; id < 1000; id++) {
      toast.add({ title: `Toast ${id}`, duration: 5000 })
    }
    toast.showAtMost(3)
    expect(toast.toasts.map(({ title }) => title)).toEqual(['Toast 997', 'Toast 998', 'Toast 999'])
    expect(vi.getTimerCount()).toBe(3)
  })

  it('stay while the focus is inside after the pointer has left', async () => {
    const { given } = start(useToast, {}, () => h(ToastViewport))
    given.add({ title: 'Saved', duration: 1000 })
    await nextTick()
    const item = document.querySelector('[data-scope="toast"][data-part="toast"]')!
    item.dispatchEvent(new Event('pointerenter'))
    item.dispatchEvent(new Event('focusin'))
    item.dispatchEvent(new Event('pointerleave'))
    vi.advanceTimersByTime(5000)
    expect(given.toasts).toHaveLength(1)
    item.dispatchEvent(new Event('focusout'))
    vi.advanceTimersByTime(1000)
    expect(given.toasts).toHaveLength(0)
  })

  it('follow a promise in one card and hand its result over', async () => {
    const { given } = start(useToast, {}, () => h(ToastViewport))
    const words = { loading: 'Saving', success: (count: number) => `Saved ${count}`, error: (reason: unknown) => (reason as Error).message }
    let finish!: (count: number) => void
    const [first, second] = [given.promise(new Promise<number>(resolve => (finish = resolve)), words), given.promise(() => Promise.reject<number>(new Error('Offline')), words)]
    expect(given.toasts.map(toast => [toast.title, toast.pending])).toEqual([['Saving', true], ['Saving', true]])
    await nextTick()
    expect(document.querySelectorAll('.m-spinner[aria-hidden]')).toHaveLength(2)
    await expect(second).rejects.toThrow('Offline')
    finish(3)
    expect(await first).toBe(3)
    expect(given.toasts.map(toast => [toast.title, toast.tone, toast.count])).toEqual([['Saved 3', 'positive', 1], ['Offline', 'negative', 1]])
    given.clear()
    const closed = given.promise(Promise.reject(new Error('Late')), { loading: 'Sending', success: 'Sent', error: 'Not sent' })
    given.clear()
    await expect(closed).rejects.toThrow('Late')
    expect(given.toasts.map(toast => toast.title)).toEqual(['Not sent'])
  })
})

describe('confirm', () => {
  const opened = () => document.querySelector('[role="alertdialog"]')?.textContent ?? ''

  it('replaces an open question, or keeps the next one waiting', async () => {
    const { app, given } = start(() => ({ ask: useConfirm(), wait: useConfirm({ busy: 'queue' }) }), {}, () => h(ConfirmDialog))
    const first = given.ask({ title: 'One?' })
    const second = given.ask({ title: 'Two?' })
    expect(await first).toBe(false)
    const third = given.wait({ title: 'Three?' })
    const fourth = given.wait({ title: 'Four?' })
    await nextTick()
    expect(opened()).toContain('Two?')
    ;[...document.querySelectorAll<HTMLElement>('[role="alertdialog"] button')].at(-1)!.click()
    const fifth = given.wait({ title: 'Five?' })
    expect(await second).toBe(true)
    await flushPromises()
    expect(opened()).toContain('Three?')
    stop(app)
    expect(await Promise.all([third, fourth, fifth])).toEqual([false, false, false])
  })
})

describe('today', () => {
  const day = (props: object, options: MomoUIOptions = {}) => {
    const { app } = start(() => null, options, () => h(Calendar as Component, props))
    const text = document.querySelector('[data-scope="calendar"] [aria-current="date"]')?.textContent?.trim()
    stop(app)
    return text
  }

  it('is the day of the given time zone or the given day, the same on the server', async () => {
    vi.useRealTimers()
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T22:30:00Z') })
    expect(day({}, { timeZone: 'Asia/Yerevan' })).toBe('23')
    expect(day({}, { timeZone: 'America/New_York' })).toBe('22')
    expect(day({ today: '2026-12-05' })).toBe('5')
    const app = createSSRApp({ render: () => h(Calendar as Component) })
    install(app, { preset: false, timeZone: 'Asia/Yerevan' })
    expect(await renderToString(app)).toMatch(/aria-current="date"[^>]*>\s*23\s*</)
  })
})

describe('requests rendered at once', () => {
  const words = defineComponent({ setup: () => {
    const { i18n } = useConfig()
    return () => h(Text, () => i18n.t('close'))
  } })

  it('do not see the preset, the language or the ids of each other', async () => {
    const view = (preset: 'material' | 'aura', locale: string, prefix: string) => {
      const app = createSSRApp({ render: () => h(ThemeScope, { density: 'compact' }, () => h(ThemeScope, { primary: 'teal' }, () => h(words))) })
      app.config.idPrefix = prefix
      install(app, { preset: false, current: createTheme(presets[preset], {}), locale })
      return () => renderToString(app)
    }
    const all: ['material' | 'aura', string, string][] = [['material', 'ru', 'a'], ['aura', 'en', 'b'], ['material', 'hy', 'c']]
    const alone: string[] = []
    for (const options of all) {
      alone.push(await view(...options)())
    }
    expect(await Promise.all(all.map(options => view(...options)).map(render => render()))).toEqual(alone)
    expect(alone[0]).toContain('Закрыть')
    expect(alone[0]).not.toBe(alone[2])
    expect(alone[1]).toContain('data-preset="aura"')
    expect(alone.join('')).not.toMatch(/<style>[^<]*&(?:quot|lt|gt|amp);/)
  })

  it('wake up on the page without a difference', async () => {
    vi.useRealTimers()
    const tree = () => defineComponent({ setup: () => () => h(ThemeScope, { density: 'compact' }, () => h(ThemeScope, { primary: 'teal' }, () => h(words))) })
    const options = (preset: 'material' | 'aura', locale: string): MomoUIOptions => ({ preset: false, current: createTheme(presets[preset], {}), locale })
    const views = [['material', 'ru', 'a'], ['aura', 'en', 'b']] as [('material' | 'aura'), string, string][]
    const pages = await Promise.all(views.map(([preset, locale, prefix]) => {
      const app = createSSRApp(tree())
      app.config.idPrefix = prefix
      install(app, options(preset, locale))
      return renderToString(app)
    }))
    const said = [vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')]
    views.forEach(([preset, locale, prefix], at) => {
      const box = document.body.appendChild(document.createElement('div'))
      box.innerHTML = pages[at]!
      const app = createSSRApp(tree())
      app.config.idPrefix = prefix
      install(app, options(preset, locale))
      app.mount(box)
      mounted.push(app)
      expect(box.innerHTML).toBe(pages[at])
    })
    await nextTick()
    expect(said.flatMap(spy => spy.mock.calls)).toEqual([])
  })
})
