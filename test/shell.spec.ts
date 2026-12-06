import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'
import MomoUI, { AppShell, fromVueI18n, FullscreenButton, LocaleSwitcher, NavigationSwitcher, ThemeSwitcher, useColorMode } from '../src/index.ts'

const tick = async () => {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 0))
}

function screen(narrow: boolean) {
  window.matchMedia = ((query: string) => ({ matches: narrow && query.includes('max-width'), media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia
}

const items = [
  { title: undefined, items: [{ label: 'Overview', href: '/', active: true }, { label: 'Clients', href: '/clients', badge: 3 }] },
  { title: 'Workspace', items: [{ label: 'Settings', href: '/settings' }] },
]

const shell = (props: Record<string, unknown>) => mount(AppShell, { attachTo: document.body, props: { items, ...props }, slots: { default: () => h('p', 'page') } })

beforeEach(() => screen(false))
afterEach(() => {
  delete document.documentElement.dataset.theme
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('AppShell navigation', () => {
  it('draws groups from data in a sidebar at the start by default', async () => {
    const wrapper = shell({})
    await tick()

    expect(wrapper.attributes('data-navigation')).toBe('start')
    expect(wrapper.findAll('[data-part="sidebar"] [data-scope="nav-list"][data-part="link"]').map(link => link.text())).toEqual(['Overview', 'Clients3', 'Settings'])
    expect(wrapper.find('[data-scope="nav-list"][data-part="title"]').text()).toBe('Workspace')
  })

  it('puts the links into the header as a row at the top', async () => {
    const wrapper = shell({ navigation: 'top' })
    await tick()

    expect(wrapper.find('[data-part="sidebar"]').exists()).toBe(false)
    expect(wrapper.find('header [data-scope="nav-list"][data-part="root"]').attributes('data-orientation')).toBe('horizontal')
  })

  it('turns them into a tab bar at the bottom, and a sidebar into one on a phone with mobile="bottom"', async () => {
    const bottom = shell({ navigation: 'bottom' })
    await tick()
    expect(bottom.find('[data-part="bar"] [data-scope="nav-list"]').attributes('data-orientation')).toBe('bar')
    bottom.unmount()

    screen(true)
    const phone = shell({ mobile: 'bottom' })
    await tick()
    expect(phone.attributes('data-navigation')).toBe('bottom')
    expect(phone.find('[data-part="toggle"]').exists()).toBe(false)
  })

  it('keeps a sidebar with reveal="hover" away until the pointer reaches its edge', async () => {
    const wrapper = shell({ reveal: 'hover' })
    await tick()
    const sidebar = () => wrapper.find('[data-part="sidebar"]')

    expect(sidebar().attributes('data-hidden')).toBeDefined()
    expect(sidebar().attributes('inert')).toBeDefined()
    await wrapper.find('[data-part="edge"]').trigger('pointerenter')
    expect(sidebar().attributes('data-hidden')).toBeUndefined()
    expect(wrapper.find('[data-part="edge"]').exists()).toBe(false)
  })

  it('hides a bar with reveal="scroll" while the page goes down and brings it back on the way up', async () => {
    const wrapper = shell({ navigation: 'bottom', reveal: 'scroll' })
    await tick()
    const scroll = async (y: number) => {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
      window.dispatchEvent(new Event('scroll'))
      await new Promise(resolve => requestAnimationFrame(resolve))
      await nextTick()
    }

    await scroll(400)
    expect(wrapper.find('[data-part="bar"]').attributes('data-hidden')).toBeDefined()
    await scroll(300)
    expect(wrapper.find('[data-part="bar"]').attributes('data-hidden')).toBeUndefined()
    await scroll(0)
  })
})

describe('switchers', () => {
  it('flips the scheme in one click and names where the click leads', async () => {
    useColorMode().set('light')
    const wrapper = mount(ThemeSwitcher)
    const button = wrapper.find('button')

    expect(button.attributes('aria-label')).toBe('Theme: Dark')
    await button.trigger('click')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(wrapper.emitted('change')).toEqual([['dark']])
  })

  it('switches the words of the kit, the language and the direction of the page', async () => {
    const wrapper = mount(LocaleSwitcher, { attachTo: document.body, global: { plugins: [[MomoUI, { preset: false }]] } })
    await wrapper.find('button').trigger('click')
    await tick()
    const options = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]

    expect(options.map(option => option.textContent?.trim())).toEqual(['English', 'Русский', 'Հայերեն'])
    expect(options[0]!.getAttribute('aria-checked')).toBe('true')
    options[2]!.click()
    await tick()
    expect(document.documentElement.lang).toBe('hy')
    expect(wrapper.emitted('change')).toEqual([['hy']])
    expect(wrapper.find('button').attributes('aria-label')).toBe('HY, Լեզու: Հայերեն')
    wrapper.unmount()
  })

  it('shows no full screen button where the browser cannot do it', async () => {
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: false })
    const wrapper = mount(FullscreenButton)
    await tick()

    expect(wrapper.find('button').exists()).toBe(false)
  })
})

describe('NavigationSwitcher', () => {
  const withSwitcher = (props: Record<string, unknown> = {}) => mount(AppShell, {
    attachTo: document.body,
    props: { items, ...props },
    slots: { actions: () => h(NavigationSwitcher), default: () => h('p', 'page') },
  })

  it('moves the navigation and keeps the choice of the person', async () => {
    localStorage.clear()
    const wrapper = withSwitcher({ persist: 'shell' })
    await tick()

    await wrapper.find('[data-scope="navigation-switcher"] button').trigger('click')
    await tick()
    const options = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
    expect(options.map(option => option.textContent?.trim())).toEqual(['Sidebar', 'Sidebar on the other side', 'Top bar', 'Bottom bar', 'Always visible', 'Show on hover', 'Hide on scroll'])
    options[3]!.click()
    await tick()

    expect(wrapper.attributes('data-navigation')).toBe('bottom')
    expect(wrapper.find('[data-part="bar"]').exists()).toBe(true)
    expect(wrapper.emitted('update:navigation')).toEqual([['bottom']])
    expect(JSON.parse(localStorage.getItem('shell')!)).toEqual({ navigation: 'bottom', reveal: 'always', collapsed: false })
    wrapper.unmount()

    const again = withSwitcher({ persist: 'shell' })
    await tick()
    expect(again.attributes('data-navigation')).toBe('bottom')
    again.unmount()
  })

  it('hides a bar at the bottom until the pointer reaches the edge', async () => {
    const wrapper = shell({ navigation: 'bottom', reveal: 'hover' })
    await tick()

    expect(wrapper.find('[data-part="bar"]').attributes('data-hidden')).toBe('')
    await wrapper.find('[data-part="edge"][data-navigation="bottom"]').trigger('pointerenter')
    expect(wrapper.find('[data-part="bar"]').attributes('data-hidden')).toBeUndefined()
    expect(wrapper.find('[data-part="edge"]').exists()).toBe(false)
  })

  it('renders nothing outside of an AppShell', () => {
    expect(mount(NavigationSwitcher).html()).toBe('<!--v-if-->')
  })
})

describe('vue-i18n', () => {
  it('takes the words and the language from the i18n of the app', async () => {
    const catalogs: Record<string, Record<string, unknown>> = { ru: {} }
    const composer = {
      locale: ref('ru'),
      availableLocales: ['ru'],
      te: () => false,
      mergeLocaleMessage: (code: string, messages: object) => void Object.assign(catalogs[code]!, messages),
      t: (key: string) => key.split('.').reduce<unknown>((node, step) => (node as Record<string, unknown>)?.[step], catalogs[composer.locale.value]) as string,
    }
    const wrapper = mount(AppShell, { props: { items }, global: { plugins: [[MomoUI, { preset: false, i18n: { global: composer } }]] } })
    await tick()

    expect(fromVueI18n(composer).t('navigation')).toBe('Навигация')
    expect(wrapper.find('[data-part="sidebar"]').attributes('aria-label')).toBe('Навигация')
  })
})
