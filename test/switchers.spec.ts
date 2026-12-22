import { config as vtu, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { AppShell, ConfirmDialog, LocaleSwitcher, MomoUI, NavigationSwitcher, ThemeSwitcher, ToastViewport, useColorMode, useConfirm, useToast, CONFIG, useConfig } from '../src/index.ts'

vtu.global.provide = { [CONFIG as symbol]: useConfig() }

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const plugins = { global: { plugins: [[MomoUI, { preset: false }]] as never } }

const choose = async (label: string) => {
  const item = [...document.querySelectorAll<HTMLElement>('[role^="menuitem"]')].find(el => el.textContent?.trim() === label)!
  item.click()
  await tick()
}

afterEach(() => {
  useColorMode().set('system')
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('ThemeSwitcher', () => {
  it('chooses from a menu without animation and skips the mode already on', async () => {
    const wrapper = mount(ThemeSwitcher, { ...plugins, props: { variant: 'menu', animated: false }, attachTo: document.body })
    useColorMode().set('light')
    await wrapper.find('button').trigger('click')
    await tick()
    await choose('Light')
    expect(wrapper.emitted('change')).toBeUndefined()
    await wrapper.find('button').trigger('click')
    await tick()
    await choose('Dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(wrapper.emitted('change')).toEqual([['dark']])
    wrapper.unmount()
  })

  it('chooses from segments', async () => {
    const wrapper = mount(ThemeSwitcher, { ...plugins, props: { variant: 'segmented', animated: false } })
    useColorMode().set('light')
    await tick()
    await wrapper.findAll('[role="radio"]')[2]!.trigger('click')
    expect(useColorMode().mode.value).toBe('system')
  })
})

describe('LocaleSwitcher', () => {
  it('offers only the languages asked for and keeps the current one', async () => {
    const wrapper = mount(LocaleSwitcher, { ...plugins, props: { locales: ['ru', 'en', 'zz'], animated: false, display: 'name' }, attachTo: document.body })
    await wrapper.find('button').trigger('pointerdown')
    await wrapper.find('button').trigger('click')
    await tick()
    expect([...document.querySelectorAll('[role="menuitemradio"]')].map(el => el.textContent?.trim())).toEqual(['Русский', 'English'])
    await choose('English')
    expect(wrapper.emitted('change')).toBeUndefined()
    await wrapper.find('button').trigger('click')
    await tick()
    await choose('Русский')
    expect(document.documentElement.lang).toBe('ru')
    expect(wrapper.find('button').attributes('aria-label')).toBe('Язык: Русский')
    wrapper.unmount()
  })

  it('names a language it does not offer by its code', () => {
    const wrapper = mount(LocaleSwitcher, { ...plugins, props: { locales: ['ru'] } })
    expect(wrapper.find('button').text()).toBe('EN')
  })
})

describe('NavigationSwitcher', () => {
  it('moves the reveal and works without reveals', async () => {
    const shell = (props: Record<string, unknown>) => mount(AppShell, {
      ...plugins,
      attachTo: document.body,
      props: { items: [{ label: 'Today', href: '/' }] },
      slots: { actions: () => h(NavigationSwitcher, props), default: () => h('p', 'page') },
    })
    const wrapper = shell({})
    const switcher = wrapper.findComponent(NavigationSwitcher)
    await switcher.find('button').trigger('pointerdown')
    await switcher.find('button').trigger('click')
    await tick()
    await choose('Show on hover')
    expect(switcher.emitted('change')).toEqual([[{ navigation: 'start', reveal: 'hover' }]])
    wrapper.unmount()

    const bare = shell({ reveals: false })
    await bare.findComponent(NavigationSwitcher).find('button').trigger('click')
    await tick()
    expect(document.querySelectorAll('[role^="menuitem"]')).toHaveLength(4)
    bare.unmount()
  })
})

describe('ToastViewport', () => {
  it('holds a toast under the pointer and focus and runs its action', async () => {
    vi.useFakeTimers()
    const action = vi.fn()
    const wrapper = mount(ToastViewport, { ...plugins, attachTo: document.body })
    const toast = useToast()
    toast.success('Saved', { action: { label: 'Undo', onClick: action }, duration: 1000 })
    toast.info('Note')
    toast.warning('Busy')
    await vi.runOnlyPendingTimersAsync()
    vi.useRealTimers()
    toast.add({ title: 'Plain', duration: 0 })
    toast.success('Done', { duration: 1000 })
    await tick()
    const item = document.querySelector<HTMLElement>('[data-scope="toast"][data-part="toast"]')!
    const titles = () => [...document.querySelectorAll('[data-scope="toast"][data-part="title"]')].map(el => el.textContent)
    expect(titles()).toEqual(['Plain', 'Done'])

    vi.useFakeTimers()
    const done = document.querySelectorAll<HTMLElement>('[data-scope="toast"][data-part="toast"]')[1]!
    done.dispatchEvent(new PointerEvent('pointerenter'))
    done.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    vi.advanceTimersByTime(2000)
    done.dispatchEvent(new PointerEvent('pointerleave'))
    done.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    vi.advanceTimersByTime(1000)
    vi.useRealTimers()
    await tick()
    expect(titles()).toEqual(['Plain'])

    item.querySelector<HTMLElement>('[data-part="close"]')!.click()
    toast.success('Saved', { action: { label: 'Undo', onClick: action }, duration: 0 })
    await tick()
    document.querySelector<HTMLElement>('[data-scope="toast"][data-part="action"]')!.click()
    await tick()
    expect(action).toHaveBeenCalledOnce()
    expect(titles()).toEqual([])
    wrapper.unmount()
  })
})

describe('ConfirmDialog', () => {
  it('answers no from the cancel button', async () => {
    const wrapper = mount(ConfirmDialog, { ...plugins, attachTo: document.body })
    const asked = useConfirm()({ title: 'Delete?' })
    await tick()
    const cancel = [...document.querySelectorAll<HTMLElement>('[role="alertdialog"] button')].find(b => b.textContent?.trim() === 'Cancel')!
    cancel.click()
    await expect(asked).resolves.toBe(false)
    wrapper.unmount()
  })
})
