import { config as vtu, flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import {
  Breadcrumbs,
  Button as MButton,
  ConfirmDialog,
  DescriptionList,
  Divider,
  Field,
  Icon,
  Kbd,
  List,
  Popover,
  Progress,
  RadioGroup,
  SegmentedControl,
  Tag,
  Timeline,
  useConfirm,
  CONFIG,
  useConfig,
} from '../src/index.ts'

vtu.global.provide = { [CONFIG as symbol]: useConfig() }

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const kinds = [
  { value: 'first', label: 'First visit', description: '45 minutes' },
  { value: 'repeat', label: 'Repeat visit' },
  { value: 'online', label: 'Online', disabled: true },
]

describe('RadioGroup', () => {
  it('takes its name from the Field label and writes the chosen value', async () => {
    const App = defineComponent({
      components: { Field, RadioGroup },
      setup: () => ({ kind: ref('first'), kinds }),
      template: '<Field label="Kind of visit" hint="Sets the length"><RadioGroup v-model="kind" :options="kinds" /></Field>',
    })
    const wrapper = mount(App, { attachTo: document.body })
    const group = wrapper.find('[role="radiogroup"]')

    expect(document.getElementById(group.attributes('aria-labelledby')!)?.textContent).toContain('Kind of visit')
    expect(document.getElementById(group.attributes('aria-describedby')!)?.textContent).toContain('Sets the length')

    const radios = wrapper.findAll('input[type="radio"]')
    expect((radios[0]!.element as HTMLInputElement).checked).toBe(true)
    expect(radios[2]!.attributes('disabled')).toBeDefined()
    expect(new Set(radios.map(r => r.attributes('name'))).size).toBe(1)

    await radios[1]!.setValue(true)
    expect((wrapper.vm as unknown as { kind: string }).kind).toBe('repeat')
    expect(wrapper.findAll('[data-part="item"]')[1]!.attributes('data-checked')).toBe('')
  })
})

describe('SegmentedControl', () => {
  const views = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month', disabled: true }]

  it('is a radio group that moves with arrows and skips disabled segments', async () => {
    const view = ref('day')
    const wrapper = mount(defineComponent({ render: () => h(SegmentedControl, { 'options': views, 'label': 'View', 'modelValue': view.value, 'onUpdate:modelValue': (v: string | number) => (view.value = String(v)) }) }), { attachTo: document.body })
    const items = wrapper.findAll('[role="radio"]')

    expect(items[0]!.attributes('aria-checked')).toBe('true')
    expect(items[0]!.attributes('tabindex')).toBe('0')
    expect(items[1]!.attributes('tabindex')).toBe('-1')

    await wrapper.find('[role="radiogroup"]').trigger('keydown', { key: 'ArrowRight' })
    expect(view.value).toBe('week')
    await wrapper.find('[role="radiogroup"]').trigger('keydown', { key: 'ArrowRight' })
    expect(view.value).toBe('day')
  })

  it('names icon-only segments by their label', () => {
    const wrapper = mount(SegmentedControl, { props: { options: views, modelValue: 'day', hideLabel: true } })

    expect(wrapper.find('[role="radio"]').attributes('aria-label')).toBe('Day')
    expect(wrapper.find('[data-part="label"]').exists()).toBe(false)
  })

  it('shows the label of an icon-only segment as a tooltip and none for a labelled one', () => {
    const icons = mount(SegmentedControl, { props: { options: views, modelValue: 'day', hideLabel: true } })
    const labelled = mount(SegmentedControl, { props: { options: views, modelValue: 'day' } })

    expect(icons.findAll('.m-tooltip')).toHaveLength(3)
    expect(labelled.find('.m-tooltip').exists()).toBe(false)
    expect(labelled.findAll('[role="radio"]')).toHaveLength(3)
  })
})

describe('Breadcrumbs', () => {
  it('links every crumb but the last, which is the current page', () => {
    const wrapper = mount(Breadcrumbs, { props: { items: [{ label: 'Patients', href: '/patients' }, { label: 'Ani Petrosyan', href: '/patients/1' }, { label: 'Visit' }] } })

    expect(wrapper.find('nav').attributes('aria-label')).toBe('Breadcrumbs')
    expect(wrapper.findAll('a').map(a => a.attributes('href'))).toEqual(['/patients', '/patients/1'])
    expect(wrapper.find('[aria-current="page"]').text()).toBe('Visit')
    expect(wrapper.findAll('[data-part="separator"]')).toHaveLength(2)
  })
})

describe('Progress', () => {
  it('reports the value and clamps the bar', () => {
    const wrapper = mount(Progress, { props: { value: 150, max: 200, label: 'Import', showValue: true } })
    const bar = wrapper.find('[role="progressbar"]')

    expect(bar.attributes('aria-valuenow')).toBe('150')
    expect(bar.attributes('aria-label')).toBe('Import')
    expect(wrapper.find('[data-part="value"]').text()).toBe('75%')
    expect(wrapper.find('[data-part="bar"]').attributes('style')).toContain('width: 75%')
  })

  it('is indeterminate without a value', () => {
    const wrapper = mount(Progress)

    expect(wrapper.attributes('data-indeterminate')).toBe('')
    expect(wrapper.find('[role="progressbar"]').attributes('aria-valuenow')).toBeUndefined()
  })
})

describe('Popover', () => {
  it('opens from its trigger, moves the focus in and closes on Escape with the focus back', async () => {
    const App = defineComponent({
      components: { Popover, MButton },
      template: `
        <Popover title="Filter">
          <template #trigger="{ props }"><MButton id="trigger" v-bind="props">Filter</MButton></template>
          <input id="inside">
        </Popover>`,
    })
    const wrapper = mount(App, { attachTo: document.body })
    const trigger = wrapper.find('#trigger')
    expect(trigger.attributes('aria-haspopup')).toBe('dialog')

    await trigger.trigger('click')
    await tick()
    const popup = document.querySelector('[role="dialog"]')!
    expect(document.getElementById(popup.getAttribute('aria-labelledby')!)?.textContent).toBe('Filter')
    expect(document.activeElement?.id).toBe('inside')

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await tick()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement?.id).toBe('trigger')
  })
})

describe('Tag', () => {
  it('names its cross after the text and emits remove', async () => {
    const wrapper = mount(Tag, { props: { removable: true }, slots: { default: 'Penicillin' }, attachTo: document.body })
    const cross = wrapper.find('button')
    const [remove, label] = cross.attributes('aria-labelledby')!.split(' ')

    expect(`${document.getElementById(remove!)!.textContent} ${document.getElementById(label!)!.textContent}`).toBe('Remove Penicillin')
    await cross.trigger('click')
    expect(wrapper.emitted('remove')).toHaveLength(1)
  })
})

describe('DescriptionList', () => {
  it('says that a value is not set and keeps phones left to right', () => {
    const wrapper = mount(DescriptionList, {
      props: { items: [{ key: 'phone', label: 'Phone', value: '+374 91 204 118', ltr: true }, { key: 'email', label: 'Email', value: null }] },
      slots: { 'value-phone': ({ item }: { item: { value?: string | number | null } }) => h('a', { href: `tel:${item.value}` }, String(item.value)) },
    })

    expect(wrapper.find('dl').exists()).toBe(true)
    expect(wrapper.findAll('dt').map(dt => dt.text())).toEqual(['Phone', 'Email'])
    expect(wrapper.find('dd[dir="ltr"] a').attributes('href')).toBe('tel:+374 91 204 118')
    expect(wrapper.find('[data-part="empty"]').text()).toBe('Not set')
  })
})

describe('List', () => {
  it('draws rows with an icon, a title, a description and actions, and leaves out what an item does not have', () => {
    const wrapper = mount(List, {
      props: { label: 'Devices', items: [{ key: 1, title: 'Chrome · Linux', description: '10.0.0.1', icon: 'lucide:monitor' }, { key: 2, title: 'Unknown device' }] },
      slots: { actions: ({ item }: { item: { key: string | number } }) => h('button', `End ${item.key}`) },
    })

    expect(wrapper.find('ul').attributes('aria-label')).toBe('Devices')
    const rows = wrapper.findAll('li')
    expect(rows.map(row => row.find('[data-part="title"]').text())).toEqual(['Chrome · Linux', 'Unknown device'])
    expect(rows[0]!.find('[data-part="icon"]').exists()).toBe(true)
    expect(rows[1]!.find('[data-part="icon"]').exists()).toBe(false)
    expect(rows[1]!.find('[data-part="description"]').exists()).toBe(false)
    expect(rows[1]!.find('[data-part="actions"] button').text()).toBe('End 2')

    const custom = mount(List, {
      props: { items: [{ key: 'a', title: 'Phone' }] },
      slots: { title: ({ item }: { item: { title: string } }) => h('strong', item.title), description: () => h('time', 'a minute ago') },
    })
    expect(custom.find('[data-part="title"] strong').text()).toBe('Phone')
    expect(custom.find('[data-part="description"] time').text()).toBe('a minute ago')
    expect(custom.find('[data-part="actions"]').exists()).toBe(false)
  })
})

describe('Timeline, Divider, Kbd and Icon', () => {
  it('render the semantics of their content', () => {
    const timeline = mount(Timeline, { props: { items: [{ id: 1, title: 'Call answered', time: 'Today, 10:30', datetime: '2026-11-06T10:30', tone: 'positive' }] } })
    expect(timeline.find('ol > li').attributes('data-tone')).toBe('positive')
    expect(timeline.find('time').attributes('datetime')).toBe('2026-11-06T10:30')
    expect(timeline.find('[data-part="details"]').exists()).toBe(false)

    const detailed = mount(Timeline, {
      props: { items: [{ id: 1, title: 'Record amended', description: 'Wrong side' }] },
      slots: { details: ({ item }: { item: { title: string } }) => h('dl', `What changed in ${item.title}`) },
    })
    expect(detailed.find('[data-part="description"] + [data-part="details"]').exists()).toBe(true)
    expect(detailed.find('[data-part="details"] dl').text()).toBe('What changed in Record amended')
    expect(detailed.find('[data-part="content"]').element.lastElementChild?.getAttribute('data-part')).toBe('details')

    const divider = mount(Divider, { props: { orientation: 'vertical' } })
    expect(divider.attributes('role')).toBe('separator')
    expect(divider.attributes('aria-orientation')).toBe('vertical')

    const kbd = mount(Kbd, { props: { keys: ['Ctrl', 'K'] } })
    expect(kbd.findAll('kbd').map(k => k.text())).toEqual(['Ctrl', 'K'])

    expect(mount(Icon, { props: { name: 'lucide:check' } }).attributes('aria-hidden')).toBe('true')
    const named = mount(Icon, { props: { name: 'lucide:check', label: 'Call' } })
    expect(named.attributes('role')).toBe('img')
    expect(named.attributes('aria-label')).toBe('Call')
  })
})

describe('useConfirm', () => {
  it('resolves with the answer and puts the focus on cancel', async () => {
    const wrapper = mount(ConfirmDialog, { attachTo: document.body })
    const confirm = useConfirm()

    const first = confirm({ title: 'Delete the patient?', confirmLabel: 'Delete', tone: 'negative' })
    await tick()
    const dialog = document.querySelector('[role="alertdialog"]')!
    expect(dialog.textContent).toContain('Delete the patient?')
    expect(document.activeElement?.textContent?.trim()).toBe('Cancel')

    const buttons = [...dialog.querySelectorAll('button')]
    expect(buttons.at(-1)?.getAttribute('data-tone')).toBe('negative')
    buttons.at(-1)!.click()
    await expect(first).resolves.toBe(true)

    const second = confirm({ title: 'Move the visit?' })
    const third = confirm({ title: 'Cancel the visit?' })
    await expect(second).resolves.toBe(false)
    await tick()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await expect(third).resolves.toBe(false)
    wrapper.unmount()
  })

  it('answers no once when the last dialog host leaves, and a new host starts empty', async () => {
    const one = mount(ConfirmDialog, { attachTo: document.body })
    const two = mount(ConfirmDialog, { attachTo: document.body })
    const confirm = useConfirm()
    const answers: boolean[] = []
    const asked = confirm({ title: 'Delete the patient?' }).then(answer => answers.push(answer))
    one.unmount()
    await tick()
    expect(answers).toEqual([])
    two.unmount()
    await asked
    expect(answers).toEqual([false])

    const host = mount(ConfirmDialog, { attachTo: document.body })
    await tick()
    expect(document.querySelector('[role="alertdialog"]')).toBeNull()
    expect(answers).toEqual([false])
    host.unmount()
  })
})
