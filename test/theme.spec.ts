import { mount } from '@vue/test-utils'
import { aura, carbon, createTheme, material, toCss } from '@momo-framework/themes'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import type { ObjectDirective } from 'vue'
import { applyPreset, Button, ThemeScope, tokens, useTheme } from '../src/index.ts'
import { vRipple } from '../src/directives/ripple.ts'

function press(el: Element, x = 5, y = 5) {
  el.dispatchEvent(new PointerEvent('pointerdown', { button: 0, clientX: x, clientY: y, bubbles: true }))
}

describe('ripple', () => {
  it('draws a wave only where the theme turns it on', () => {
    const wrapper = mount(Button, { slots: { default: 'Save' }, attachTo: document.body })
    const button = wrapper.find('button').element as HTMLElement

    button.style.setProperty('--m-ripple', 'off')
    press(button)
    expect(button.querySelector('.m-ripple')).toBeNull()

    button.style.setProperty('--m-ripple', 'on')
    press(button)
    expect(button.querySelector('.m-ripple > span')).not.toBeNull()
  })

  it('ends the wave of its own pointer and leaves nothing behind when the button goes', async () => {
    const wrapper = mount(Button, { slots: { default: 'Save' }, attachTo: document.body })
    const button = wrapper.find('button').element as HTMLElement
    button.style.setProperty('--m-ripple', 'on')
    const down = (pointerId: number) => button.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId, bubbles: true }))
    const up = (pointerId: number) => window.dispatchEvent(new PointerEvent('pointerup', { pointerId }))
    const waves = () => button.querySelectorAll('.m-ripple > span').length
    down(1)
    down(2)
    up(1)
    await vi.waitFor(() => expect(waves()).toBe(1))
    up(3)
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(waves()).toBe(1)
    const removed = vi.spyOn(window, 'removeEventListener')
    wrapper.unmount()
    expect(removed.mock.calls.map(([name]) => name)).toEqual(['pointerup', 'pointercancel'])
    expect(button.querySelector('.m-ripple')).toBeNull()
    removed.mockRestore()
  })

  it('draws the wave on the marked part when the theme asks for it', () => {
    const host = document.createElement('a')
    host.innerHTML = '<span data-ripple-surface></span>'
    document.body.append(host)
    ;(vRipple as ObjectDirective<HTMLElement>).mounted!(host, { value: undefined } as never, null as never, null)
    host.style.setProperty('--m-ripple', 'on')
    host.style.setProperty('--m-ripple-surface', 'part')
    press(host)
    expect(host.querySelector(':scope > .m-ripple')).toBeNull()
    expect(host.querySelector('[data-ripple-surface] > .m-ripple > span')).not.toBeNull()
    host.querySelector('[data-ripple-surface]')!.remove()
    press(host)
    expect(host.querySelector(':scope > .m-ripple > span')).not.toBeNull()
    host.remove()
  })

  it('stays off on a disabled button', () => {
    const wrapper = mount(Button, { props: { disabled: true }, slots: { default: 'Save' }, attachTo: document.body })
    const button = wrapper.find('button').element as HTMLElement
    button.style.setProperty('--m-ripple', 'on')
    press(button)

    expect(button.querySelector('.m-ripple')).toBeNull()
  })
})

describe('useTheme', () => {
  it('changes colours and keeps them when the preset changes', () => {
    applyPreset(material)
    const theme = useTheme()
    theme.set({ primary: 'teal', density: 'compact' })
    theme.use(carbon)

    expect(theme.state.value.name).toBe('carbon')
    expect(theme.state.value.options).toMatchObject({ primary: 'teal', density: 'compact' })
    expect(document.documentElement.dataset.preset).toBe('carbon')
    expect(document.getElementById('momo-tokens')?.textContent).toContain('--m-control-height-md: 2rem')
  })

  it('merges any tokens', () => {
    applyPreset(material)
    useTheme().update({ semantic: { radius: { surface: '20px' } } })

    expect(document.getElementById('momo-tokens')?.textContent).toContain('--m-radius-surface: 20px')
  })
})

describe('ThemeScope', () => {
  it('scopes a preset and a scheme to its subtree', async () => {
    const wrapper = mount(defineComponent({ render: () => h(ThemeScope, { preset: carbon, primary: 'rose', scheme: 'dark', dir: 'rtl' }, () => h(Button, null, () => 'Go')) }))
    await nextTick()
    const root = wrapper.find('[data-momo-theme]')
    const id = root.attributes('data-momo-theme')

    expect(root.attributes('data-theme')).toBe('dark')
    expect(root.attributes('dir')).toBe('rtl')
    expect(root.attributes('data-preset')).toBe('carbon')
    expect(root.find('style').text()).toContain(`[data-momo-theme="${id}"] {`)
    expect(root.find('style').text()).toContain('--m-radius-control: 0px')
    expect(root.find('.m-button').exists()).toBe(true)
  })
})

describe('ThemeScope in a ThemeScope', () => {
  it('adds the density to the colour, scheme and direction of the outer one', () => {
    const wrapper = mount(ThemeScope, { props: { preset: carbon, primary: 'rose', scheme: 'dark', dir: 'rtl' }, slots: { default: () => h(ThemeScope, { density: 'compact', class: 'in' }) } })
    const root = wrapper.find('.in')
    const css = root.find('style').text()
    const rose = toCss(createTheme(carbon, { primary: 'rose' }))

    expect(root.attributes('data-theme')).toBe('dark')
    expect(root.attributes('data-preset')).toBe('carbon')
    expect(css).toContain('--m-radius-control: 0px')
    expect(css).toContain(/--m-primary-600: [^;]+;/.exec(rose)![0])
    expect(css).toContain('--m-control-height-md: 2rem;')
  })

  it('takes a preset of its own and keeps the scheme', () => {
    const wrapper = mount(ThemeScope, { props: { preset: carbon, scheme: 'dark' }, slots: { default: () => h(ThemeScope, { preset: aura, class: 'in' }) } })

    expect(wrapper.find('.in').attributes()).toMatchObject({ 'data-preset': 'aura', 'data-theme': 'dark' })
  })
})

describe('tokens', () => {
  it('turns component tokens into inline variables with references', () => {
    expect(tokens('switch', { trackChecked: '{warning.solid}', thumb: '1rem' })).toEqual({
      '--m-switch-track-checked': 'var(--m-warning-solid)',
      '--m-switch-thumb': '1rem',
    })
  })
})
