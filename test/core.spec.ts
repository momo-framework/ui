import { mount } from '@vue/test-utils'
import { aura, createTheme, flatten, material, presets } from '@momo-framework/themes'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import MomoUI, { applyPreset, Button, usePart } from '../src/index.ts'

describe('pass-through', () => {
  const Probe = defineComponent({
    props: { pt: Object, unstyled: { type: Boolean, default: undefined } },
    setup(props) {
      const part = usePart('probe', props)
      return () => h('div', part('root', { open: true, size: 'md', off: false }), [h('span', part('icon'))])
    },
  })

  it('gives every part its scope, part and state, and the kit class to the root', () => {
    const root = mount(Probe).find('div')

    expect(root.attributes()).toMatchObject({ 'data-scope': 'probe', 'data-part': 'root', 'data-open': '', 'data-size': 'md', 'class': 'm-probe' })
    expect(root.attributes('data-off')).toBeUndefined()
  })

  it('merges global and local pt, local last, classes joined', () => {
    const wrapper = mount(Probe, {
      props: { pt: { root: { 'class': 'local', 'data-x': 'local' }, icon: ({ state }: { state: object }) => ({ title: String(Object.keys(state).length) }) } },
      global: { plugins: [[MomoUI, { preset: false, components: false, pt: { probe: { root: { 'class': 'global', 'data-x': 'global' } } } }]] },
    })

    expect(wrapper.find('div').classes()).toEqual(['m-probe', 'global', 'local'])
    expect(wrapper.find('div').attributes('data-x')).toBe('local')
    expect(wrapper.find('span').attributes('title')).toBe('0')
  })

  it('drops the kit class when unstyled, globally or per instance', () => {
    expect(mount(Probe, { props: { unstyled: true } }).find('div').classes()).toEqual([])
    expect(mount(Probe, { global: { plugins: [[MomoUI, { preset: false, unstyled: true }]] } }).find('div').classes()).toEqual([])
  })
})

describe('plugin', () => {
  it('registers prefixed components, writes the preset and takes a locale', () => {
    const App = defineComponent({ template: '<MSpinner />' })
    const wrapper = mount(App, { global: { plugins: [[MomoUI, { locale: 'ru' }]] } })

    expect(wrapper.find('[role="status"]').attributes('aria-label')).toBe('Загрузка')
    expect(document.getElementById('momo-tokens')?.textContent).toContain('--m-primary-600')
    expect(document.documentElement.dataset.preset).toBe('material')
  })

  it('puts the tokens after styles already on the page and replaces them on the next call', () => {
    document.head.innerHTML = '<style id="built">@layer momo.tokens { :root { --m-radius-control: 1px; } }</style>'
    applyPreset(material)
    applyPreset(aura)

    expect([...document.head.querySelectorAll('style')].map(s => s.id)).toEqual(['built', 'momo-tokens'])
    expect(document.getElementById('momo-tokens')?.textContent).toContain('--m-radius-control: 6px')
    expect(document.documentElement.dataset.preset).toBe('aura')
  })

  it('takes any prefix', () => {
    const App = defineComponent({ template: '<UiButton>Save</UiButton>' })
    const wrapper = mount(App, { global: { plugins: [[MomoUI, { prefix: 'Ui', preset: false }]] } })

    expect(wrapper.findComponent(Button).exists()).toBe(true)
  })
})

describe('styles', () => {
  it.each(Object.values(presets).flatMap(p => [p, createTheme(p, { primary: 'noir', inputVariant: 'filled' })]))('read only tokens that $name defines', (preset) => {
    const flat = flatten(preset)
    const known = new Set([...flat.common.keys(), ...flat.light.keys()])
    const dir = join(process.cwd(), 'src/styles')
    const css = readdirSync(dir).map(file => readFileSync(join(dir, file), 'utf8')).join('\n')
    const kit = readFileSync(join(dir, 'tokens.css'), 'utf8')
    const local = new Set([...css.matchAll(/(--(?:_|m-tone-)[\w-]+):/g), ...kit.matchAll(/(--m-[\w-]+):/g)].map(m => m[1]))
    const used = [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]!))]

    expect(used.filter(name => !known.has(name) && !local.has(name) && !name.startsWith('--_'))).toEqual([])
  })
})
