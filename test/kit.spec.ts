import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import MomoUI, {
  Accordion,
  AspectRatio,
  Button,
  ButtonGroup,
  Card,
  Collapsible,
  Container,
  Defaults,
  Grid,
  Input,
  NumberInput,
  PinInput,
  ScrollArea,
  Slider,
  Spacer,
  Split,
  Stack,
  Stat,
  Stepper,
  ToggleButton,
  VisuallyHidden,
  useDefaults,
} from '../src/index.ts'

const plugin = (options = {}) => ({ global: { plugins: [[MomoUI, { preset: false, components: false, ...options }]] as never } })

describe('defaults on three levels', () => {
  it('takes the prop first, then the nearest parent, then the plugin, then the kit', () => {
    const tree = (props: Record<string, unknown>) => h(Defaults, { values: { Button: { size: 'sm', tone: 'neutral' } } }, () => h(Defaults, { values: { Button: { tone: 'negative' }, Input: { size: 'lg' } } }, () => [h(Button, props, () => 'Go'), h(Input)]))
    const wrapper = mount(defineComponent({ render: () => tree({}) }), plugin({ defaults: { Button: { variant: 'outline', size: 'lg' } } }))

    const button = wrapper.find('button')
    expect(button.attributes()).toMatchObject({ 'data-size': 'sm', 'data-tone': 'negative', 'data-variant': 'outline' })
    expect(wrapper.find('.m-input').attributes('data-size')).toBe('lg')

    const own = mount(defineComponent({ render: () => tree({ size: 'md', tone: 'primary' }) }), plugin())
    expect(own.find('button').attributes()).toMatchObject({ 'data-size': 'md', 'data-tone': 'primary', 'data-variant': 'solid' })
  })

  it('keeps an explicit false of a prop', () => {
    const Probe = defineComponent({
      props: { flag: { type: Boolean, default: undefined } },
      setup(props) {
        const ui = useDefaults('Probe', props, { flag: true })
        return () => h('i', String(ui.value.flag))
      },
    })
    expect(mount(Probe, { props: { flag: false } }).text()).toBe('false')
    expect(mount(Probe).text()).toBe('true')
  })
})

describe('layout primitives', () => {
  it('stack and container speak the space scale through data attributes', () => {
    const stack = mount(Stack, { props: { direction: 'row', gap: 'xs', wrap: true, align: 'center', justify: 'between' }, slots: { default: 'a' } })
    expect(stack.attributes()).toMatchObject({ 'class': 'm-stack', 'data-direction': 'row', 'data-gap': 'xs', 'data-wrap': '', 'data-align': 'center', 'data-justify': 'between' })
    expect(mount(Stack).attributes('data-gap')).toBe('md')
    expect(mount(Stack).attributes('data-grow')).toBeUndefined()
    expect(mount(Stack, { props: { grow: true } }).attributes('data-grow')).toBeDefined()

    expect(mount(Container, { props: { fill: true } }).attributes('data-fill')).toBeDefined()
    expect(mount(Split, { props: { fill: true } }).attributes('data-fill')).toBeDefined()
    const container = mount(Container, { props: { as: 'main', size: 'prose', padding: 'none' } })
    expect(container.element.tagName).toBe('MAIN')
    expect(container.attributes()).toMatchObject({ 'data-size': 'prose', 'data-padding': 'none' })
  })

  it('grid builds its columns from a count, a template or a minimum width', () => {
    expect(mount(Grid, { props: { columns: 3 } }).attributes('style')).toContain('--_columns: repeat(3, minmax(0, 1fr))')
    expect(mount(Grid, { props: { columns: '2fr 1fr' } }).attributes('style')).toContain('--_columns: 2fr 1fr')
    expect(mount(Grid, { props: { min: '12rem' } }).attributes('style')).toContain('auto-fill, minmax(min(12rem, 100%), 1fr)')
    expect(mount(Grid, { props: { min: '16rem', columns: 3 } }).attributes('style')).toContain('auto-fill, minmax(max(min(16rem, 100%), calc((100% - 2 * var(--_gap)) / 3)), 1fr)')
    expect(mount(Grid, { props: { min: '16rem', columns: 1 } }).attributes('style')).toContain('auto-fill, minmax(min(16rem, 100%), 1fr)')
    const fit = mount(Grid, { props: { min: '12rem', fit: true, gap: 'lg', rowGap: 'xs' } })
    expect(fit.attributes('style')).toContain('auto-fit')
    expect(fit.attributes()).toMatchObject({ 'data-gap': 'lg', 'data-row-gap': 'xs' })
  })

  it('split puts the aside on either side', () => {
    const start = mount(Split, { slots: { default: 'main', aside: 'filters' } })
    expect(start.findAll('[data-part]').slice(1).map(n => n.attributes('data-part'))).toEqual(['aside', 'main'])
    const end = mount(Split, { props: { side: 'end', asideWidth: '20rem', contentMin: '60%', sticky: true }, slots: { default: 'main', aside: 'filters' } })
    expect(end.findAll('[data-part]').slice(1).map(n => n.attributes('data-part'))).toEqual(['main', 'aside'])
    expect(end.attributes('style')).toContain('--_aside: 20rem')
    expect(end.attributes('data-sticky')).toBe('')
  })

  it('split leaves no room for an aside it was not given', () => {
    const lone = mount(Split, { props: { side: 'end' }, slots: { default: 'main' } })
    expect(lone.findAll('[data-part]').slice(1).map(n => n.attributes('data-part'))).toEqual(['main'])
  })

  it('spacer, aspect ratio and visually hidden', () => {
    expect(mount(Spacer).attributes('aria-hidden')).toBe('true')
    expect(mount(AspectRatio, { props: { ratio: 1 } }).attributes('style')).toContain('aspect-ratio: 1')
    expect(mount(VisuallyHidden, { slots: { default: 'Skip' } }).classes()).toContain('m-visually-hidden')
    expect(mount(VisuallyHidden, { props: { focusable: true, as: 'a' } }).classes()).toContain('m-visually-hidden-focusable')
  })

  it('scroll area becomes focusable and named only when it scrolls', async () => {
    const observe = vi.fn()
    const disconnect = vi.fn()
    let callback: () => void = () => undefined
    vi.stubGlobal('ResizeObserver', class {
      constructor(run: () => void) {
        callback = run
      }

      observe = observe
      disconnect = disconnect
    })
    const wrapper = mount(ScrollArea, { props: { label: 'Visits', maxHeight: '10rem' }, attachTo: document.body })
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(wrapper.attributes()).toMatchObject({ 'role': 'region', 'aria-label': 'Visits', 'class': 'm-scroll-area' })
    expect(wrapper.find('.m-scroll-bars').exists()).toBe(true)
    Object.defineProperty(wrapper.element, 'scrollHeight', { value: 500 })
    callback()
    await nextTick()
    expect(wrapper.attributes('tabindex')).toBe('0')
    wrapper.unmount()
    expect(disconnect).toHaveBeenCalled()
    vi.unstubAllGlobals()

    for (const scrollbar of ['overlay', 'thin', 'hidden', 'native'] as const) {
      expect(mount(ScrollArea, { props: { scrollbar, unstyled: true } }).attributes('class'), scrollbar).toBeUndefined()
    }
    const plain = mount(ScrollArea, { props: { scrollbar: 'hidden', orientation: 'horizontal' } })
    expect(plain.classes()).toContain('m-scrollbar-none')
    expect(plain.attributes('role')).toBeUndefined()
    plain.unmount()
    expect(mount(ScrollArea, { props: { scrollbar: 'native' } }).classes()).toEqual(['m-scroll-area'])
  })
})

describe('ButtonGroup and ToggleButton', () => {
  it('passes its size, variant and tone to the buttons inside', () => {
    const wrapper = mount(ButtonGroup, { props: { size: 'sm', variant: 'outline', label: 'View', orientation: 'vertical' }, slots: { default: () => [h(Button, () => 'A'), h(ToggleButton, () => 'B')] } })
    expect(wrapper.attributes()).toMatchObject({ 'role': 'group', 'aria-label': 'View', 'data-orientation': 'vertical', 'data-attached': '' })
    const [first, second] = wrapper.findAll('button')
    expect(first!.attributes()).toMatchObject({ 'data-size': 'sm', 'data-variant': 'outline', 'data-tone': 'primary' })
    expect(second!.attributes('data-size')).toBe('sm')
    expect(mount(ButtonGroup, { props: { attached: false } }).attributes('data-attached')).toBeUndefined()
  })

  it('toggle button flips aria-pressed and its look', async () => {
    const pressed = ref(false)
    const wrapper = mount(ToggleButton, { props: { 'pressed': pressed.value, 'onUpdate:pressed': (v: boolean) => wrapper.setProps({ pressed: v }) }, slots: { default: 'Bold', leading: 'B', trailing: 'b' } })
    const button = wrapper.find('button')
    expect(button.attributes()).toMatchObject({ 'aria-pressed': 'false', 'data-variant': 'ghost', 'data-tone': 'neutral' })
    await button.trigger('click')
    expect(button.attributes()).toMatchObject({ 'aria-pressed': 'true', 'data-variant': 'soft', 'data-pressed': '' })
    expect(mount(ToggleButton, { slots: { default: 'x' } }).findAll('[data-part="leading"]')).toHaveLength(0)
  })
})

describe('Card', () => {
  it('draws only the parts it is given', () => {
    const full = mount(Card, { props: { title: 'Plan', description: 'Monthly', variant: 'elevated', level: 2 }, slots: { default: 'Body', media: '<img alt="">', actions: '<button>Edit</button>', footer: 'Foot' } })
    expect(full.find('h2').text()).toBe('Plan')
    expect(full.findAll('[data-part]').slice(1).map(n => n.attributes('data-part'))).toEqual(['media', 'body', 'header', 'title', 'description', 'actions', 'footer'])
    expect(full.attributes('data-variant')).toBe('elevated')

    const bare = mount(Card, { slots: { default: 'Body' } })
    expect(bare.element.tagName).toBe('ARTICLE')
    expect(bare.find('header').exists()).toBe(false)
    expect(mount(Card, { slots: { actions: 'x' } }).find('h3').exists()).toBe(false)
  })
})

describe('Collapsible and Accordion', () => {
  it('collapsible ties the button to its region and toggles', async () => {
    const wrapper = mount(Collapsible, { props: { 'title': 'More', 'open': false, 'onUpdate:open': (v: boolean) => wrapper.setProps({ open: v }) }, slots: { default: 'Hidden text' } })
    const trigger = wrapper.find('button')
    const region = wrapper.find('[role="region"]')
    expect(trigger.attributes('aria-controls')).toBe(region.attributes('id'))
    expect(region.attributes('aria-labelledby')).toBe(trigger.attributes('id'))
    expect(region.attributes('inert')).toBeDefined()
    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(region.attributes('inert')).toBeUndefined()
    expect(mount(Collapsible, { slots: { title: 'Own' } }).find('[data-part="title"]').text()).toBe('Own')
  })

  const items = [{ value: 'a', title: 'A', content: 'one' }, { value: 'b', title: 'B', content: 'two', disabled: true }, { value: 'c', title: 'C', content: 'three' }]

  it('keeps one item open, or many with multiple', async () => {
    const single = mount(Accordion, { props: { 'items': items, 'modelValue': null, 'onUpdate:modelValue': (v: unknown) => single.setProps({ modelValue: v as string }) } })
    const triggers = () => single.findAll('button')
    await triggers()[0]!.trigger('click')
    expect(single.props('modelValue')).toBe('a')
    await triggers()[2]!.trigger('click')
    expect(single.props('modelValue')).toBe('c')
    await triggers()[2]!.trigger('click')
    expect(single.props('modelValue')).toBeNull()

    const many = mount(Accordion, { props: { 'items': items, 'multiple': true, 'modelValue': null, 'onUpdate:modelValue': (v: unknown) => many.setProps({ modelValue: v as string[] }) } })
    await many.findAll('button')[0]!.trigger('click')
    await many.findAll('button')[2]!.trigger('click')
    expect(many.props('modelValue')).toEqual(['a', 'c'])
    await many.findAll('button')[0]!.trigger('click')
    expect(many.props('modelValue')).toEqual(['c'])
  })

  it('moves the focus between headers with arrows, Home and End, skipping disabled ones', async () => {
    const wrapper = mount(Accordion, { props: { items, modelValue: 'a' }, attachTo: document.body, slots: { title: ({ item }: { item: { title: string } }) => `#${item.title}`, item: (({ item }: { item: { content: string } }) => item.content.toUpperCase()) as never } })
    const [first, , last] = wrapper.findAll('[data-part="trigger"]')
    expect(first!.text()).toBe('#A')
    expect(wrapper.text()).toContain('ONE')
    ;(first!.element as HTMLElement).focus()
    await first!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(last!.element)
    await last!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(first!.element)
    await first!.trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(last!.element)
    await last!.trigger('keydown', { key: 'Home' })
    expect(document.activeElement).toBe(first!.element)
    await first!.trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(last!.element)
    await last!.trigger('keydown', { key: 'Enter' })
    expect(document.activeElement).toBe(last!.element)
    await wrapper.find('[data-part="inner"]').trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(last!.element)
    wrapper.unmount()
  })
})

describe('Stat', () => {
  it('colours the change by its direction and meaning', () => {
    const up = mount(Stat, { props: { label: 'Visits', value: 12500, delta: 4.2, hint: 'This week' }, slots: { icon: 'i' } })
    expect(up.find('[data-part="value"]').text()).toBe('12,500')
    expect(up.find('[data-part="delta"]').attributes()).toMatchObject({ 'data-tone': 'positive', 'data-trend': 'up' })
    expect(up.find('[data-part="delta"]').text()).toBe('+4.2%')
    expect(up.find('[data-part="icon"]').exists()).toBe(true)
    expect(up.findAll('dl > *').map(part => part.attributes('data-part'))).toEqual(['label', 'hint', 'value', 'delta'])

    const down = mount(Stat, { props: { label: 'Wait', value: '4 min', delta: -10, invert: true, deltaLabel: '-10 s' } })
    expect(down.find('[data-part="delta"]').attributes('data-tone')).toBe('positive')
    expect(down.find('[data-part="delta"]').text()).toBe('-10 s')
    expect(mount(Stat, { props: { label: 'L', value: 1, delta: -1 } }).find('[data-part="delta"]').attributes('data-tone')).toBe('negative')

    const flat = mount(Stat, { props: { label: 'L', value: 1, delta: 0 } })
    expect(flat.find('[data-part="delta"]').attributes('data-tone')).toBe('neutral')
    expect(flat.find('svg').exists()).toBe(false)
    expect(mount(Stat, { props: { label: 'L', value: 1 } }).find('[data-part="delta"]').exists()).toBe(false)
  })

  it('holds the line of the value with a skeleton while it loads', () => {
    const stat = mount(Stat, { props: { label: 'Visits', value: 0, delta: 3, hint: 'This week', loading: true } })
    expect(stat.find('[data-part="root"]').attributes('aria-busy')).toBe('true')
    expect(stat.find('[data-part="value"] .m-skeleton').exists()).toBe(true)
    expect(stat.find('[data-part="value"]').text()).toBe('')
    expect(stat.find('[data-part="delta"]').exists()).toBe(false)
    expect(stat.find('[data-part="hint"]').exists()).toBe(false)
  })
})

describe('NumberInput', () => {
  const make = (props: Record<string, unknown> = {}) => {
    const wrapper = mount(NumberInput, { props: { 'modelValue': null, 'onUpdate:modelValue': (v: number | null) => wrapper.setProps({ modelValue: v }), ...props } })
    return wrapper
  }

  it('steps with buttons and keys inside its bounds', async () => {
    const wrapper = make({ min: 0, max: 10, step: 2 })
    const input = wrapper.find('input')
    expect(input.attributes()).toMatchObject({ 'role': 'spinbutton', 'aria-valuemin': '0', 'aria-valuemax': '10' })
    await wrapper.find('[data-part="increment"]').trigger('click')
    expect(wrapper.props('modelValue')).toBe(2)
    for (const [key, value] of [['ArrowUp', 4], ['ArrowDown', 2], ['PageUp', 10], ['PageDown', 0], ['End', 10], ['Home', 0]] as const) {
      await input.trigger('keydown', { key })
      expect(wrapper.props('modelValue'), key).toBe(value)
    }
    expect(wrapper.find('[data-part="decrement"]').attributes('disabled')).toBeDefined()
    await input.trigger('keydown', { key: 'ArrowUp', isComposing: true })
    expect(wrapper.props('modelValue')).toBe(0)
    await input.trigger('keydown', { key: 'a' })
    expect(wrapper.props('modelValue')).toBe(0)
  })

  it('reads what is typed in the locale and clamps it on blur or Enter', async () => {
    const wrapper = make({ step: 0.5, max: 100, format: { minimumFractionDigits: 1 } })
    const input = wrapper.find('input')
    await input.setValue('12.25')
    await input.trigger('blur')
    expect(wrapper.props('modelValue')).toBe(12.25)
    expect(input.element.value).toBe('12.25')
    await input.setValue('500')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.props('modelValue')).toBe(100)
    await input.setValue('abc')
    await input.trigger('blur')
    expect(wrapper.props('modelValue')).toBe(100)
    await input.setValue('-')
    await input.trigger('blur')
    expect(wrapper.props('modelValue')).toBeNull()
    expect(input.element.value).toBe('')
  })

  it('starts from zero or from min, keeps Home and End without bounds, and stays still when read-only', async () => {
    const free = make()
    await free.find('input').trigger('keydown', { key: 'ArrowUp' })
    expect(free.props('modelValue')).toBe(1)
    await free.find('input').trigger('keydown', { key: 'Home' })
    await free.find('input').trigger('keydown', { key: 'End' })
    expect(free.props('modelValue')).toBe(1)
    expect(free.find('input').attributes('aria-valuemin')).toBeUndefined()

    const bounded = make({ min: 5 })
    await bounded.find('[data-part="decrement"]').trigger('click')
    expect(bounded.props('modelValue')).toBe(5)

    const locked = make({ readonly: true, modelValue: 3 })
    await locked.find('input').trigger('keydown', { key: 'ArrowUp' })
    expect(locked.props('modelValue')).toBe(3)
    expect(locked.find('[data-part="increment"]').attributes('disabled')).toBeDefined()

    expect(make({ controls: false }).find('button').exists()).toBe(false)
    const whole = make({ modelValue: 7, invalid: true, format: { maximumFractionDigits: 0 } })
    expect(whole.find('input').element.value).toBe('7')
    expect(whole.find('input').attributes('aria-invalid')).toBe('true')
    await whole.find('input').setValue('9')
    await whole.find('input').trigger('blur')
    expect(whole.props('modelValue')).toBe(9)
  })

  it('keeps every typed decimal whatever the step, and steps without float noise', async () => {
    const result = make({ step: 0.1 })
    const input = result.find('input')
    await input.setValue('0.012')
    await input.trigger('blur')
    expect(result.props('modelValue')).toBe(0.012)
    expect(input.element.value).toBe('0.012')
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(result.props('modelValue')).toBe(0.112)

    const drift = make({ step: 0.1, modelValue: 0.2 })
    await drift.find('[data-part="increment"]').trigger('click')
    expect(drift.props('modelValue')).toBe(0.3)

    const tiny = make({ step: 1e-7, modelValue: 0 })
    await tiny.find('[data-part="increment"]').trigger('click')
    expect(tiny.props('modelValue')).toBe(1e-7)

    const money = make({ format: { maximumFractionDigits: 2 } })
    await money.find('input').setValue('1.005')
    await money.find('input').trigger('blur')
    expect(money.props('modelValue')).toBe(Number((1.005).toFixed(2)))
  })

  it('uses a comma where the locale does', async () => {
    const wrapper = mount(NumberInput, { ...plugin({ locale: 'ru' }), props: { 'modelValue': null, 'step': 0.1, 'onUpdate:modelValue': (v: number | null) => wrapper.setProps({ modelValue: v }) } })
    const input = wrapper.find('input')
    await input.setValue('1,5')
    await input.trigger('blur')
    expect(wrapper.props('modelValue')).toBe(1.5)
    expect(input.element.value).toBe('1,5')
    expect(wrapper.find('[data-part="increment"]').attributes('aria-label')).toBe('Увеличить')
  })
})

describe('Slider', () => {
  it('fills the track and shows the value and marks', async () => {
    const wrapper = mount(Slider, { props: { 'modelValue': 25, 'showValue': true, 'marks': [0, 50, 100], 'label': 'Volume', 'onUpdate:modelValue': (v: number) => wrapper.setProps({ modelValue: v }) } })
    expect(wrapper.attributes('style')).toContain('--_fill: 25%')
    expect(wrapper.find('output').text()).toBe('25')
    expect(wrapper.findAll('[data-part="mark"]').map(m => m.attributes('style'))).toEqual(['inset-inline-start: 0%;', 'inset-inline-start: 50%;', 'inset-inline-start: 100%;'])
    expect(wrapper.find('input').attributes('aria-valuetext')).toBeUndefined()
    await wrapper.find('input').setValue('60')
    expect(wrapper.props('modelValue')).toBe(60)

    const money = mount(Slider, { props: { modelValue: 5, format: { style: 'percent' }, min: 0, max: 1, step: 0.1 } })
    expect(money.find('input').attributes('aria-valuetext')).toBe('500%')
    expect(money.find('input').attributes('aria-label')).toBeUndefined()
  })
})

describe('PinInput', () => {
  const make = (props: Record<string, unknown> = {}) => {
    const wrapper = mount(PinInput, { attachTo: document.body, props: { 'length': 4, 'modelValue': '', 'onUpdate:modelValue': (v: string) => wrapper.setProps({ modelValue: v }), ...props } })
    return wrapper
  }

  it('fills cells one by one, skips letters in numeric mode and reports completion', async () => {
    const wrapper = make()
    const cells = () => wrapper.findAll('input')
    expect(cells()).toHaveLength(4)
    expect(cells()[0]!.attributes('autocomplete')).toBe('one-time-code')
    expect(cells()[1]!.attributes('aria-label')).toBe('Character 2 of 4')
    await cells()[0]!.setValue('1')
    await cells()[1]!.setValue('x')
    expect(wrapper.props('modelValue')).toBe('1')
    await cells()[3]!.setValue('2')
    expect(wrapper.props('modelValue')).toBe('12')
    expect(document.activeElement).toBe(cells()[2]!.element)
    await cells()[2]!.setValue('3456')
    expect(wrapper.props('modelValue')).toBe('1234')
    expect(wrapper.emitted('complete')).toEqual([['1234']])
    wrapper.unmount()
  })

  it('takes a pasted code, deletes, and walks with arrows', async () => {
    const wrapper = make({ type: 'alphanumeric', mask: true, label: 'Code', invalid: true })
    expect(wrapper.attributes('aria-label')).toBe('Code')
    expect(wrapper.find('input').attributes('aria-invalid')).toBe('true')
    const cells = () => wrapper.findAll('input')
    expect(cells()[0]!.attributes('type')).toBe('password')
    const paste = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'a-b c9' } })
    cells()[0]!.element.dispatchEvent(paste)
    await nextTick()
    expect(wrapper.props('modelValue')).toBe('abc9')

    cells()[1]!.element.dispatchEvent(new Event('paste', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(wrapper.props('modelValue')).toBe('abc9')

    await cells()[1]!.setValue('')
    expect(wrapper.props('modelValue')).toBe('ac9')

    await cells()[3]!.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.props('modelValue')).toBe('ac')
    expect(document.activeElement).toBe(cells()[2]!.element)
    await cells()[0]!.trigger('keydown', { key: 'Backspace' })
    await cells()[1]!.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.props('modelValue')).toBe('ac')

    await cells()[1]!.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(cells()[2]!.element)
    await cells()[1]!.trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(cells()[0]!.element)
    await cells()[0]!.trigger('keydown', { key: 'ArrowLeft' })
    await cells()[0]!.trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(cells()[3]!.element)
    await cells()[3]!.trigger('keydown', { key: 'Tab' })
    await cells()[2]!.trigger('focus')
    wrapper.unmount()
  })
  it('does not send a full code again for a refused character or an empty paste', async () => {
    const wrapper = make({ length: 6, modelValue: '123456' })
    const cells = () => wrapper.findAll('input')
    await cells()[5]!.setValue('z')
    const paste = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => '' } })
    cells()[2]!.element.dispatchEvent(paste)
    await cells()[0]!.setValue('1')
    expect(wrapper.emitted('complete')).toBeUndefined()
    await cells()[0]!.setValue('9')
    expect(wrapper.emitted('complete')).toEqual([['923456']])
    wrapper.unmount()
  })

  it('takes a two digit autofill into an empty cell and one new digit into a full one', async () => {
    const wrapper = make()
    const cells = () => wrapper.findAll('input')
    await cells()[0]!.setValue('12')
    expect(wrapper.props('modelValue')).toBe('12')
    const cell = cells()[0]!.element
    cell.value = '17'
    cell.setSelectionRange(2, 2)
    cell.dispatchEvent(new Event('input'))
    await nextTick()
    expect(wrapper.props('modelValue')).toBe('72')
    wrapper.unmount()
  })
})

describe('Stepper', () => {
  const steps = [{ title: 'Patient' }, { title: 'Time', description: 'Pick a slot', invalid: true }, { title: 'Pay' }, { title: 'Done', disabled: true }]

  it('marks past, current and future steps and keeps the future closed when linear', async () => {
    const wrapper = mount(Stepper, { props: { 'steps': steps, 'modelValue': 1, 'onUpdate:modelValue': (v: number) => wrapper.setProps({ modelValue: v }) } })
    const items = wrapper.findAll('li')
    expect(items.map(i => i.attributes('data-status'))).toEqual(['complete', 'current', 'upcoming', 'upcoming'])
    expect(wrapper.find('[aria-current="step"]').text()).toContain('Time')
    expect(wrapper.find('nav').attributes('aria-label')).toBe('Steps')
    expect(items[2]!.find('button').attributes('disabled')).toBeDefined()
    expect(items[1]!.find('[data-part="marker"]').attributes('data-invalid')).toBe('')
    expect(wrapper.findAll('[data-part="separator"]')).toHaveLength(3)
    await items[0]!.find('button').trigger('click')
    expect(wrapper.props('modelValue')).toBe(0)

    const free = mount(Stepper, { props: { steps, linear: false, label: 'Booking', orientation: 'vertical' } })
    expect(free.findAll('button').map(b => b.attributes('disabled') !== undefined)).toEqual([false, false, false, true])
    expect(free.find('nav').attributes('aria-label')).toBe('Booking')
  })
})
