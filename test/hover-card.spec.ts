import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import MomoUI, { HoverCard, Tooltip } from '../src/index.ts'

const card = () => document.querySelector<HTMLElement>('[data-scope="hover-card"][data-part="content"]')
const plain = { plugins: [[MomoUI, { preset: false, motion: false }] as [typeof MomoUI, object]], stubs: { transition: false } }

const make = (props: Record<string, unknown> = {}) => mount(HoverCard, {
  attachTo: document.body,
  global: plain,
  props: { openDelay: 100, closeDelay: 50, ...props },
  slots: { default: '<a id="who" href="#ani" aria-describedby="hint">Ani Petrosyan</a>', content: '<p>Patient since 2019</p><a id="inside" href="#visits">Visits</a>' },
})

const after = async (ms: number) => {
  vi.advanceTimersByTime(ms)
  await nextTick()
  await nextTick()
}
const on = (target: Element | null, type: string, pointerType = 'mouse') => target!.dispatchEvent(new PointerEvent(type, { pointerType }))
const who = () => document.getElementById('who') as HTMLElement
const root = () => document.querySelector('[data-scope="hover-card"][data-part="root"]')
const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('HoverCard', () => {
  it('opens after the delay on hover, stays while the pointer is on the card and closes after it leaves', async () => {
    const wrapper = make()
    expect(card()).toBeNull()
    expect(who().getAttribute('aria-describedby')).toBe('hint')

    on(root(), 'pointerenter')
    await after(99)
    expect(card()).toBeNull()
    await after(1)
    expect(who().getAttribute('aria-describedby')).toBe(`hint ${card()!.id}`)
    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])

    on(root(), 'pointerleave')
    on(card(), 'pointerenter')
    await after(200)
    expect(card()).not.toBeNull()
    on(card(), 'pointerleave')
    await after(50)
    expect(card()).toBeNull()
    expect(who().getAttribute('aria-describedby')).toBe('hint')
  })

  it('ignores a touch and stays open while the focus is on it, wherever the pointer goes', async () => {
    make()
    on(root(), 'pointerenter', 'touch')
    await after(500)
    expect(card()).toBeNull()

    who().focus()
    await after(100)
    expect(card()).not.toBeNull()
    on(root(), 'pointerenter')
    on(root(), 'pointerleave')
    await after(200)
    expect(card()).not.toBeNull()
    document.getElementById('inside')!.focus()
    await after(200)
    on(card(), 'pointerenter')
    on(card(), 'pointerleave')
    await after(200)
    expect(card()).not.toBeNull()
    document.getElementById('inside')!.blur()
    await after(50)
    expect(card()).toBeNull()
  })

  it('stays open under the pointer when the focus leaves', async () => {
    make()
    who().focus()
    on(root(), 'pointerenter')
    await after(100)
    who().blur()
    await after(200)
    expect(card()).not.toBeNull()
  })

  it('gives the focus back on Escape and waits for the next action to open again', async () => {
    make()
    who().focus()
    await after(100)
    document.getElementById('inside')!.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(card()).not.toBeNull()
    escape()
    await after(0)
    expect(card()).toBeNull()
    expect(document.activeElement).toBe(who())
    await after(1000)
    expect(card()).toBeNull()
    who().blur()
    who().focus()
    await after(100)
    expect(card()).not.toBeNull()
  })

  it('does not open from the focus of a click', async () => {
    make()
    vi.spyOn(who(), 'matches').mockReturnValue(false)
    who().focus()
    await after(500)
    expect(card()).toBeNull()
  })

  it('stays closed when disabled and closes when it becomes disabled', async () => {
    const wrapper = make({ disabled: true })
    on(root(), 'pointerenter')
    await after(500)
    expect(card()).toBeNull()

    await wrapper.setProps({ disabled: false, open: true })
    expect(card()).not.toBeNull()
    await wrapper.setProps({ disabled: true })
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    await wrapper.setProps({ disabled: false })
  })

  it('keeps no content of closed cards on a page with hundreds of them', async () => {
    const content = vi.fn(() => 'Patient')
    for (const count of [20, 500]) {
      const wrapper = mount(defineComponent({
        components: { HoverCard },
        setup: () => ({ count, content }),
        template: '<HoverCard v-for="n in count" :key="n" :open-delay="0"><a href="#x">{{ n }}</a><template #content>{{ content() }}</template></HoverCard>',
      }), { attachTo: document.body, global: plain })
      expect(document.querySelectorAll('[data-scope="hover-card"][data-part="content"]')).toHaveLength(0)
      expect(content).not.toHaveBeenCalled()
      on(root(), 'pointerenter')
      await after(0)
      expect(document.querySelectorAll('[data-scope="hover-card"][data-part="content"]')).toHaveLength(1)
      content.mockClear()
      wrapper.unmount()
    }
  })
})

describe('the description of a trigger', () => {
  it('takes and drops only the id of the tooltip', async () => {
    const disabled = ref(false)
    const hint = ref<string | undefined>('hint error')
    const second = ref(false)
    const wrapper = mount(defineComponent({
      components: { Tooltip },
      setup: () => ({ disabled, hint, second }),
      template: '<Tooltip text="Call back" :disabled="disabled"><a v-if="second" id="b" href="#b">B</a><button v-else id="a" :aria-describedby="hint">A</button></Tooltip>',
    }), { attachTo: document.body, global: plain })
    const own = document.querySelector('[role="tooltip"]')!.id
    const described = (id: string) => document.getElementById(id)!.getAttribute('aria-describedby')
    expect(described('a')).toBe(`hint error ${own}`)
    disabled.value = true
    await nextTick()
    expect(described('a')).toBe('hint error')
    disabled.value = false
    await nextTick()
    hint.value = undefined
    await nextTick()
    expect(described('a')).toBe(own)
    const first = document.getElementById('a')!
    second.value = true
    await nextTick()
    expect(first.getAttribute('aria-describedby')).toBeNull()
    expect(described('b')).toBe(own)
    const trigger = document.getElementById('b')!
    wrapper.unmount()
    expect(trigger.getAttribute('aria-describedby')).toBeNull()
  })

  it('has nothing to describe in an empty tooltip', async () => {
    const wrapper = mount(Tooltip, { props: { text: 'Alone' }, global: plain })
    await nextTick()
    expect(wrapper.find('[aria-describedby]').exists()).toBe(false)
  })

  it('shows a tooltip on the focus of the keyboard, not on the focus of a click', async () => {
    mount(Tooltip, { props: { text: 'Call back' }, slots: { default: '<button id="call">Call</button>' }, attachTo: document.body, global: plain })
    const button = document.getElementById('call')!
    const tip = document.querySelector<HTMLElement>('[role="tooltip"]')!
    const matches = vi.spyOn(button, 'matches').mockReturnValue(false)
    button.focus()
    await after(500)
    expect(tip.style.display).toBe('none')
    matches.mockRestore()
    button.blur()
    button.focus()
    await after(0)
    expect(tip.style.display).not.toBe('none')
  })
})
