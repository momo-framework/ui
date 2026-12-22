import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { server } from 'vitest/browser'
import { defineComponent, nextTick, ref } from 'vue'
import { createTheme, presets, toCss } from '@momo-framework/themes'
import { applyPreset, Dialog, Menu, Popover, Select, ThemeScope } from '../../src/index.ts'
import index from '../../src/styles/index.css?inline'

const stubs = { 'transition': false, 'transition-group': false }

const settle = async () => {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 60))
}

afterEach(() => document.body.replaceChildren())

describe('a popup of a theme scope', () => {
  const popups = {
    Select: { template: '<MSelect open :options="[]"><template #footer><i class="probe">in</i></template></MSelect>', layer: '.m-select-popup' },
    Popover: { template: '<MPopover open title="Visit"><i class="probe">in</i></MPopover>', layer: '.m-popover-popup' },
    Dialog: { template: '<MDialog open title="Visit"><i class="probe">in</i></MDialog>', layer: '.m-dialog' },
    Menu: { template: '<MMenu :items="[{ label: 1 }]" label="Visit"><template #trigger="{ props }"><button id="open" v-bind="props">1</button></template><template #item><i class="probe">in</i></template></MMenu>', layer: '.m-menu-popup' },
  }
  const NAMES = ['--m-primary-solid', '--m-control-height-md', '--m-surface-base', '--m-text-default']
  const read = (node: Element) => {
    const style = getComputedStyle(node)
    return [...NAMES.map(name => style.getPropertyValue(name)), style.direction, style.colorScheme]
  }

  it.each(Object.entries(popups))('%s keeps the colours, density, scheme and direction in body, also after a change', async (_, { template, layer }) => {
    applyPreset(createTheme(presets.material))
    const primary = ref('teal')
    mount(defineComponent({
      components: { MSelect: Select, MPopover: Popover, MDialog: Dialog, MMenu: Menu, ThemeScope },
      setup: () => ({ primary }),
      template: `<ThemeScope :primary="primary" scheme="dark" dir="rtl"><ThemeScope density="compact"><b class="source" style="color: var(--m-text-default)">out</b>${template}</ThemeScope></ThemeScope>`,
    }), { attachTo: document.body, global: { stubs } })
    await settle()
    document.getElementById('open')?.click()
    await settle()
    const source = document.querySelector('.source')!
    const popup = document.querySelector(layer)!
    const outside = read(document.body)
    expect(source.closest('[data-momo-theme]')!.contains(popup)).toBe(false)
    expect(read(popup)).toEqual(read(source))
    expect(read(popup).slice(4)).toEqual(['rtl', 'dark'])
    expect(read(popup).filter((value, at) => value === outside[at])).toEqual([])
    expect(getComputedStyle(popup.querySelector('.probe')!).color).toBe(getComputedStyle(source).color)

    const painted = () => (server.browser === 'firefox' ? popup.querySelector('.probe')! : popup)
    const before = read(painted())[0]
    primary.value = 'rose'
    await expect.poll(() => read(painted())[0]).not.toBe(before)
    expect(read(painted())).toEqual(read(source))
  })
})

describe('the kit in a page of its own styles', () => {
  const PAGE = '<style>h1 { color: rgb(200, 0, 0) } ul { margin: 7px 0 }</style><h1>News</h1><p>Text</p><ul><li>One</li></ul><button>Buy</button><input value="1"><a href="#">Go</a><table><tr><th>A</th><td>1</td></tr></table><fieldset>F</fieldset><hr><code>x</code><img alt="i" width="5" height="5"><div class="m-panel" id="widget"><h2>In</h2></div>'
  const frame = async (css: string, reset: boolean) => {
    const element = document.createElement('iframe')
    element.srcdoc = `<!doctype html><html${reset ? '' : ' data-m-reset="off"'}><head><style>${css}</style></head><body>${PAGE}</body></html>`
    const loaded = new Promise(resolve => element.addEventListener('load', resolve, { once: true }))
    document.body.append(element)
    await loaded
    const page = element.contentDocument!
    await expect.poll(() => page.querySelector('h1')!.getBoundingClientRect().width).toBeGreaterThan(0)
    return [...page.body.querySelectorAll('h1, p, ul, li, button, input, a, table, th, td, fieldset, hr, code, img')].map((node) => {
      const style = element.contentWindow!.getComputedStyle(node)
      return `${node.tagName}: ${[...style].filter(name => !name.startsWith('--')).map(name => `${name}=${style.getPropertyValue(name)}`).join('; ')}`
    })
  }
  const differing = (a: string[], b: string[]) => a.flatMap((line, at) => {
    const other = new Set(b[at]!.split('; '))
    return line === b[at] ? [] : [`${line.split(':')[0]}: ${line.replace(/^\w+: /, '').split('; ').filter(value => !other.has(value) && !other.has(`${line.split(':')[0]}: ${value}`)).slice(0, 6).join('; ')}`]
  })

  it('leaves the heading, the list and the button of the page as they were without the reset', async () => {
    const kit = `${index}\n${toCss(presets.material)}`
    const alone = await frame(':root { color-scheme: light }', false)
    expect(differing(await frame(kit, false), alone)).toEqual([])
    expect(differing(await frame(kit, true), alone).length).toBeGreaterThan(5)
  })
})
