import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { sheet } from './sheets.ts'
import { Alert, Avatar, Breadcrumbs, Button, Combobox, Dialog, Field, FullscreenButton, Input, MomoUI, Pagination, Panel, Popover, Progress, RadioGroup, SegmentedControl, Select, Skeleton, Tabs, Tag, Textarea, Tooltip } from '../src/index.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const plugins = { global: { plugins: [[MomoUI, { preset: false }]] as never } }

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const nameOf = (button: Element) => (button.getAttribute('aria-labelledby') ?? '').split(' ').map(id => document.getElementById(id)?.textContent?.trim()).filter(Boolean).join(' ')

describe('Alert', () => {
  it('has a close button and slots for text and actions', async () => {
    const wrapper = mount(Alert, { ...plugins, props: { title: 'Saved', dismissible: true }, slots: { default: 'Text', actions: '<button>Undo</button>' } })
    expect(wrapper.find('[data-part="description"]').text()).toBe('Text')
    expect(wrapper.find('[data-part="actions"]').exists()).toBe(true)
    await wrapper.find('[data-part="close"]').trigger('click')
    expect(wrapper.emitted('dismiss')).toHaveLength(1)
  })
})

describe('Avatar', () => {
  it('tries a new picture after a broken one', async () => {
    const wrapper = mount(Avatar, { props: { name: 'ani  petrosyan', src: '/a.png' } })
    await wrapper.find('img').trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toBe('AP')
    await wrapper.setProps({ src: '/b.png' })
    expect(wrapper.find('img').exists()).toBe(true)
  })
})

describe('Breadcrumbs', () => {
  it('uses RouterLink when the app has one and plain links otherwise', () => {
    const RouterLink = defineComponent({ props: { to: { type: [String, Object], required: true } }, setup: (props, { slots }) => () => h('a', { 'href': String(props.to), 'data-router': '' }, slots.default?.()) })
    const items = [{ label: 'Home', to: '/' }, { label: 'Site', href: 'https://a.b' }, { label: 'Group' }, { label: 'Ani' }]
    const routed = mount(Breadcrumbs, { props: { items }, global: { components: { RouterLink } } })
    expect(routed.findAll('[data-router]')).toHaveLength(1)
    const plain = mount(Breadcrumbs, { props: { items } })
    expect(plain.find('a[href="/"]').exists()).toBe(true)
    expect(plain.findAll('span[data-part="link"]').map(s => s.text())).toEqual(['Group'])
  })
})

describe('Dialog', () => {
  it('takes a custom header, closes from the footer and ignores dismissal when asked', async () => {
    const open = ref(true)
    const wrapper = mount(defineComponent({
      components: { MDialog: Dialog },
      setup: () => ({ open }),
      template: `<MDialog v-model:open="open" :dismissible="false" :closable="false">
        <template #header><strong>Own header</strong></template>
        <template #footer="{ close }"><button id="done" @click="close">Done</button></template>
      </MDialog>`,
    }), { ...plugins, attachTo: document.body })
    await tick()
    const panel = document.querySelector('[role="dialog"]')!
    expect(document.getElementById(panel.getAttribute('aria-labelledby')!)?.textContent).toBe('Own header')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await tick()
    expect(open.value).toBe(true)
    ;(document.getElementById('done') as HTMLElement).click()
    await tick()
    expect(open.value).toBe(false)
    wrapper.unmount()
  })

  it('has no header and no name without a title', async () => {
    const wrapper = mount(Dialog, { ...plugins, props: { open: true, closable: false }, attachTo: document.body })
    await tick()
    const panel = document.querySelector('[role="dialog"]')!
    expect(panel.getAttribute('aria-labelledby')).toBeNull()
    expect(panel.querySelector('header')).toBeNull()
    wrapper.unmount()
  })
})

describe('FullscreenButton', () => {
  it('shows only where fullscreen works and toggles it', async () => {
    let current: Element | null = null
    const enter = (element: Element) => {
      current = element
      document.dispatchEvent(new Event('fullscreenchange'))
    }
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true })
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => current })
    Element.prototype.requestFullscreen = vi.fn(async function (this: Element) {
      enter(this)
    })
    document.exitFullscreen = vi.fn(async () => {
      current = null
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    const wrapper = mount(FullscreenButton, { ...plugins, attachTo: document.body })
    await tick()
    const button = wrapper.find('button')
    expect(button.attributes('aria-label')).toBe('Full screen')
    await button.trigger('click')
    await tick()
    expect(wrapper.find('button').attributes('aria-label')).toBe('Exit full screen')
    await wrapper.find('button').trigger('click')
    await tick()
    expect(wrapper.find('button').attributes('aria-label')).toBe('Full screen')
    wrapper.unmount()

    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => false })
    const hidden = mount(FullscreenButton, plugins)
    await tick()
    expect(hidden.find('button').exists()).toBe(false)
  })
})

describe('Input and Textarea', () => {
  it('has slots on both sides and focuses from outside', async () => {
    const wrapper = mount(Input, { props: { modelValue: '' }, slots: { leading: '+', trailing: 'kg' }, attachTo: document.body })
    expect(wrapper.find('[data-part="leading"]').text()).toBe('+')
    expect(wrapper.find('[data-part="trailing"]').text()).toBe('kg')
    ;(wrapper.vm as unknown as { focus: () => void }).focus()
    expect(document.activeElement).toBe(wrapper.find('input').element)
    wrapper.unmount()
  })

  it('grows with the text up to a limit', async () => {
    const wrapper = mount(Textarea, { props: { 'modelValue': 'a', 'autosize': true, 'maxRows': 2, 'invalid': true, 'onUpdate:modelValue': (v?: string | null): unknown => wrapper.setProps({ modelValue: v }) }, attachTo: document.body })
    const area = wrapper.find('textarea').element
    Object.defineProperty(area, 'scrollHeight', { configurable: true, value: 500 })
    await wrapper.find('textarea').setValue('a\nb\nc\nd')
    await tick()
    expect(area.style.height).toBe('40px')
    expect(wrapper.find('textarea').attributes('aria-invalid')).toBe('true')
    ;(wrapper.vm as unknown as { focus: () => void }).focus()
    expect(document.activeElement).toBe(area)
    wrapper.unmount()
  })
})

describe('a field with a button', () => {
  const send = () => h(Button, { 'square': true, 'aria-label': 'Send' }, () => '↑')

  it('keeps the button of an input inside its frame, so focus and border are one', () => {
    const wrapper = mount(Input, { props: { modelValue: 'hi' }, slots: { action: send } })
    const root = wrapper.find('.m-input')

    expect(root.attributes('data-action')).toBeDefined()
    expect(root.find('[data-part="action"] .m-button').attributes('aria-label')).toBe('Send')
    expect(wrapper.find('[data-part="action"]').element.previousElementSibling?.tagName).toBe('INPUT')
  })

  it('groups a textarea and its button in one frame with the attributes of the page on the group', async () => {
    const wrapper = mount(Textarea, { props: { 'modelValue': '', 'autosize': true, 'invalid': true, 'onUpdate:modelValue': (v?: string | null): unknown => wrapper.setProps({ modelValue: v }) }, attrs: { 'class': 'grow', 'style': 'flex: 1', 'aria-label': 'Message' }, slots: { action: send }, attachTo: document.body })
    const group = wrapper.find('.m-textarea-group')

    expect(group.classes()).toContain('grow')
    expect(group.attributes('data-invalid')).toBeDefined()
    expect(group.find('textarea').attributes('aria-label')).toBe('Message')
    expect(group.find('textarea').classes()).not.toContain('grow')
    expect(group.find('[data-part="action"] .m-button').exists()).toBe(true)
    expect(group.attributes('style')).toContain('flex-grow: 1')
    await group.find('textarea').setValue('Hello')
    expect(wrapper.props('modelValue')).toBe('Hello')
    ;(wrapper.vm as unknown as { focus: () => void }).focus()
    expect(document.activeElement).toBe(group.find('textarea').element)
    wrapper.unmount()
  })

  it('rounds only the outer corners and rings the whole group on focus', () => {
    const input = sheet('components/input.css')
    const textarea = sheet('components/textarea.css')

    expect(input).toMatch(/\.m-input > \[data-part='action'\] > \.m-button \{[^}]*border-start-start-radius: 0;\s*border-end-start-radius: 0;/)
    expect(textarea).toMatch(/\.m-textarea-group > \[data-part='action'\] > \.m-button \{[^}]*border-start-start-radius: 0;\s*border-end-start-radius: 0;/)
    expect(textarea).toMatch(/\.m-textarea-group > \.m-textarea \{[^}]*border-start-end-radius: 0;\s*border-end-end-radius: 0;/)
    expect(textarea).toMatch(/\.m-textarea-group:focus-within \{\s*box-shadow: var\(--m-input-focus-shadow\);/)
    expect(textarea).toMatch(/\.m-textarea-group > \.m-textarea:focus \{\s*box-shadow: none;/)
  })

  it('leaves a field without a button as it was', () => {
    const wrapper = mount(Textarea, { props: { modelValue: '' }, attrs: { class: 'grow' } })

    const grouped = mount(Textarea, { props: { modelValue: '' }, slots: { action: () => h(Button, { 'aria-label': 'Send' }) } })
    expect(grouped.find('textarea').attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.find('.m-textarea-group').exists()).toBe(false)
    expect(wrapper.find('textarea').classes()).toContain('grow')
  })
})

describe('Pagination', () => {
  it('shows a near page instead of a gap of one and walks back', async () => {
    const wrapper = mount(Pagination, { ...plugins, props: { 'total': 100, 'pageSize': 10, 'page': 4, 'onUpdate:page': (v: number) => wrapper.setProps({ page: v }) } })
    const labels = () => wrapper.findAll('[data-part="page"], [data-part="gap"]').map(el => el.text())
    expect(labels()).toEqual(['1', '2', '3', '4', '5', '…', '10'])
    await wrapper.setProps({ page: 7 })
    expect(labels()).toEqual(['1', '…', '6', '7', '8', '9', '10'])
    await wrapper.find('[data-part="previous"]').trigger('click')
    expect(wrapper.props('page')).toBe(6)
    await wrapper.findAll('[data-part="page"]')[0]!.trigger('click')
    expect(wrapper.props('page')).toBe(1)
    await wrapper.setProps({ total: 0, page: Number.NaN })
    expect(wrapper.find('[data-part="range"]').text()).toContain('0')
  })
})

describe('Skeleton', () => {
  it('takes only its own width, so several sit in one row', () => {
    const sized = mount(Skeleton, { ...plugins, props: { width: '3.5rem', height: '2rem' } })
    expect(sized.attributes('style')).toContain('width: 3.5rem')
    expect(sized.find('[data-part="line"]').attributes('style')).toContain('height: 2rem')
    expect(mount(Skeleton, { ...plugins, props: { lines: 3 } }).attributes('style')).toBeUndefined()
  })
})

describe('Panel and Field', () => {
  it('draws a header only when there is something in it', () => {
    expect(mount(Panel).find('header').exists()).toBe(false)
    const panel = mount(Panel, { props: { title: 'Details', description: 'From the card', level: 2 } })
    expect(panel.find('h2').text()).toBe('Details')
    expect(panel.find('[data-part="description"]').text()).toBe('From the card')
  })

  it('puts the body and the footer together beside the header when aside', () => {
    const aside = mount(Panel, { props: { title: 'Password', description: 'Change it once a year', aside: true }, slots: { default: '<form>Fields</form>', footer: '<button>Save</button>' } })
    expect(aside.attributes('data-aside')).toBeDefined()
    expect(aside.find('[data-part="content"] > [data-part="body"] form').exists()).toBe(true)
    expect(aside.find('[data-part="content"] > [data-part="footer"] button').text()).toBe('Save')
    expect(aside.find('header + [data-part="content"]').exists()).toBe(true)

    const plain = mount(Panel, { props: { aside: true }, slots: { default: 'Only a body' } })
    expect(plain.find('[data-part="content"] [data-part="footer"]').exists()).toBe(false)
    expect(mount(Panel, { slots: { default: 'x' } }).find('[data-part="content"]').exists()).toBe(false)
  })

  it('takes the label from a slot', () => {
    const wrapper = mount(Field, { slots: { label: 'Phone', default: '<input>' } })
    expect(wrapper.find('label').text()).toBe('Phone')
    expect(mount(Field, { slots: { default: '<input>' } }).find('label').exists()).toBe(false)
  })
})

describe('Progress', () => {
  it('clamps the value and has no value when it runs without end', () => {
    const over = mount(Progress, { props: { value: 150 } })
    expect(over.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('100')
    expect(over.find('[data-part="bar"]').attributes('style')).toContain('100%')
    const endless = mount(Progress, { props: { value: null } })
    expect(endless.find('[role="progressbar"]').attributes('aria-valuenow')).toBeUndefined()
  })
})

describe('RadioGroup and SegmentedControl', () => {
  it('names a group by the field around it', () => {
    const wrapper = mount(defineComponent({
      components: { Field, RadioGroup },
      template: '<Field label="Shift"><RadioGroup :model-value="1" :options="[{ value: 1, label: \'Day\' }]" /></Field>',
    }))
    const group = wrapper.find('[role="radiogroup"]')
    expect(document.getElementById(group.attributes('aria-labelledby')!)).toBeNull()
    expect(group.attributes('aria-labelledby')).toMatch(/-label$/)
  })

  it('walks the other way in RTL and ignores other keys', async () => {
    const wrapper = mount(SegmentedControl, {
      props: { 'modelValue': 'a', 'options': [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C', disabled: true }], 'onUpdate:modelValue': (v: string | number): unknown => wrapper.setProps({ modelValue: v }) },
      attrs: { dir: 'rtl', style: 'direction: rtl' },
      attachTo: document.body,
    })
    const root = wrapper.find('[role="radiogroup"]')
    await root.trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.props('modelValue')).toBe('b')
    await root.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.props('modelValue')).toBe('a')
    await root.trigger('keydown', { key: 'Enter' })
    expect(wrapper.props('modelValue')).toBe('a')
    wrapper.unmount()
  })
})

describe('directives of the kit', () => {
  it('brings the ripple along without the plugin', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mount(Tabs, { props: { modelValue: 'a', items: [{ value: 'a', label: 'A' }] } })
    mount(Select, { props: { 'options': [{ value: 1, label: 'One' }], 'aria-label': 'Pick' } })
    mount(Combobox, { props: { 'options': [], 'aria-label': 'Find' } })
    expect(warn.mock.calls.flat().join(' ')).not.toContain('Failed to resolve directive')
    warn.mockRestore()
  })
})

describe('Tabs', () => {
  it('chooses by click and ignores other keys', async () => {
    const wrapper = mount(Tabs, { props: { 'modelValue': 'a', 'items': [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], 'onUpdate:modelValue': (v: string | number): unknown => wrapper.setProps({ modelValue: v }) } })
    expect(wrapper.find('[role="tab"]').attributes('aria-controls')).toBeUndefined()
    await wrapper.findAll('[role="tab"]')[1]!.trigger('click')
    expect(wrapper.props('modelValue')).toBe('b')
    await wrapper.find('[role="tablist"]').trigger('keydown', { key: 'Enter' })
    expect(wrapper.props('modelValue')).toBe('b')
  })
  it('walks the other way in RTL', async () => {
    const wrapper = mount(Tabs, {
      props: { 'modelValue': 'a', 'items': [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }], 'onUpdate:modelValue': (v: string | number): unknown => wrapper.setProps({ modelValue: v }) },
      attrs: { dir: 'rtl', style: 'direction: rtl' },
      attachTo: document.body,
    })
    const list = wrapper.find('[role="tablist"]')
    await list.trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.props('modelValue')).toBe('b')
    await list.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.props('modelValue')).toBe('a')
    await list.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.props('modelValue')).toBe('c')
    wrapper.unmount()
  })
})

describe('Tag', () => {
  it('names its remove button by the text of the slot', async () => {
    const wrapper = mount(Tag, { ...plugins, props: { removable: true }, slots: { default: 'Urgent', leading: '!' }, attachTo: document.body })
    expect(wrapper.find('[data-part="leading"]').text()).toBe('!')
    expect(nameOf(wrapper.find('[data-part="remove"]').element)).toBe('Remove Urgent')
    await wrapper.find('[data-part="remove"]').trigger('click')
    expect(wrapper.emitted('remove')).toHaveLength(1)
    wrapper.unmount()
    const bare = mount(Tag, { ...plugins, props: { removable: true }, slots: { default: () => h(defineComponent({ render: () => h('i') })) }, attachTo: document.body })
    expect(nameOf(bare.find('[data-part="remove"]').element)).toBe('Remove')
    bare.unmount()
    const trailed = mount(Tag, { ...plugins, slots: { default: 'Urgent', trailing: '×' } })
    expect(trailed.attributes('data-trailing')).toBe('')
    expect(trailed.find('[data-part="trailing"]').text()).toBe('×')
    trailed.unmount()
  })
})

describe('Tooltip', () => {
  it('does not open from a touch, which has no hover to close it', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Tooltip, { props: { text: 'Call back', delay: 0 }, slots: { default: '<button>Call</button>' }, attachTo: document.body })

    wrapper.find('[data-part="root"]').element.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }))
    vi.runAllTimers()
    await nextTick()
    expect(document.querySelector<HTMLElement>('[role="tooltip"]')?.style.display).toBe('none')
    vi.useRealTimers()
  })

  it('opens after a delay on hover and closes on Escape', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Tooltip, { props: { text: 'Call back', delay: 300 }, slots: { default: '<button>Call</button>' }, attachTo: document.body })
    const tip = () => document.querySelector<HTMLElement>('[role="tooltip"]')!
    const shown = () => tip().style.display !== 'none'
    await wrapper.find('[data-part="root"]').trigger('pointerenter')
    vi.advanceTimersByTime(299)
    await nextTick()
    expect(shown()).toBe(false)
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(shown()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))
    await nextTick()
    expect(shown()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(shown()).toBe(false)
    await wrapper.setProps({ disabled: true })
    expect(wrapper.find('button').attributes('aria-describedby')).toBeUndefined()
    await wrapper.find('[data-part="root"]').trigger('pointerenter')
    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(shown()).toBe(false)
    wrapper.unmount()
  })
})

describe('Popover', () => {
  it('focuses its popup when nothing inside takes focus and closes from the body', async () => {
    const open = ref(false)
    const wrapper = mount(defineComponent({
      components: { Popover },
      setup: () => ({ open }),
      template: `<Popover v-model:open="open">
        <template #trigger="{ props }"><button id="t" v-bind="props">Open</button></template>
        <template #default="{ close }"><span id="x" @click="close">Text</span></template>
      </Popover>`,
    }), { ...plugins, attachTo: document.body })
    await wrapper.find('#t').trigger('click')
    await tick()
    const popup = document.querySelector('[role="dialog"]') as HTMLElement
    expect(popup.getAttribute('aria-labelledby')).toBeNull()
    expect(document.activeElement).toBe(popup)
    document.getElementById('x')!.click()
    await tick()
    expect(open.value).toBe(false)
    await wrapper.find('#t').trigger('click')
    await tick()
    await wrapper.find('#t').trigger('click')
    await tick()
    expect(open.value).toBe(false)
    wrapper.unmount()
  })
})

describe('leftovers of small components', () => {
  it('closes a dialog by its button and ignores a press inside it', async () => {
    const wrapper = mount(Dialog, { ...plugins, props: { 'open': true, 'title': 'Card', 'onUpdate:open': (v: boolean) => wrapper.setProps({ open: v }) }, attachTo: document.body })
    await tick()
    document.querySelector('[role="dialog"]')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await tick()
    expect(wrapper.props('open')).toBe(true)
    document.querySelector<HTMLElement>('[data-scope="dialog"][data-part="close"]')!.click()
    await tick()
    expect(wrapper.emitted('close')).toEqual([['button']])
    wrapper.unmount()
  })

  it('keeps a popover open on a press inside and focuses its first control', async () => {
    const wrapper = mount(Popover, {
      ...plugins,
      props: { 'open': false, 'title': 'Filter', 'onUpdate:open': (v: boolean) => wrapper.setProps({ open: v }) },
      slots: { trigger: '<template #trigger="{ props }"><button id="t" v-bind="props">Open</button></template>', default: '<input id="first">' },
      attachTo: document.body,
    })
    await wrapper.find('#t').trigger('click')
    await tick()
    expect(document.activeElement?.id).toBe('first')
    document.getElementById('first')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await tick()
    expect(wrapper.props('open')).toBe(true)
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await tick()
    expect(wrapper.props('open')).toBe(false)
    expect(document.activeElement?.id).not.toBe('t')
    wrapper.unmount()
  })

  it('shows the tooltip at once on focus and takes the tag label from its prop', async () => {
    vi.useFakeTimers()
    const tip = mount(Tooltip, { props: { text: 'Call back' }, slots: { default: '<button>Call</button>' }, attachTo: document.body })
    await tip.find('button').trigger('focusin')
    vi.advanceTimersByTime(0)
    await nextTick()
    expect(document.querySelector<HTMLElement>('[role="tooltip"]')!.style.display).not.toBe('none')
    tip.unmount()
    expect(mount(Tag, { ...plugins, props: { label: 'Urgent' } }).text()).toBe('Urgent')
  })

  it('draws a title without a description, clamps below zero and names a radio group by its label', () => {
    expect(mount(Panel, { props: { title: 'Details' } }).find('[data-part="description"]').exists()).toBe(false)
    const below = mount(Progress, { props: { value: -5, max: 50 } })
    expect(below.find('[data-part="bar"]').attributes('style')).toContain('0%')
    const group = mount(RadioGroup, { props: { modelValue: 1, label: 'Shift', options: [{ value: 1, label: 'Day' }] } })
    expect(group.find('[role="radiogroup"]').attributes('aria-labelledby')).toBeUndefined()
  })
})

describe('parts without styles', () => {
  it('drops the kit classes from a tooltip and a header without a title', async () => {
    const tip = mount(Tooltip, { props: { text: 'Hint', unstyled: true }, slots: { default: '<button>i</button>' }, attachTo: document.body })
    expect(document.querySelector('[role="tooltip"]')!.className).toBe('')
    tip.unmount()
    const panel = mount(Panel, { slots: { actions: '<button>Edit</button>' } })
    expect(panel.find('header').exists()).toBe(true)
    expect(panel.find('h3').exists()).toBe(false)
  })

  it('keeps the focus in the combobox input when an option is pressed', async () => {
    const { Combobox } = await import('../src/index.ts')
    const wrapper = mount(Combobox, { props: { 'options': [{ value: 1, label: 'Ani' }], 'query': '', 'onUpdate:query': (v: string): unknown => wrapper.setProps({ query: v }) }, attachTo: document.body })
    await wrapper.find('input').setValue('a')
    await tick()
    const press = new PointerEvent('pointerdown', { bubbles: true, cancelable: true })
    document.querySelector('[role="option"]')!.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(true)
    wrapper.unmount()
  })
})
