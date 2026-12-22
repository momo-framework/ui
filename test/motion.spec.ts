import { flushPromises, mount } from '@vue/test-utils'
import { loadGsap } from '@momo-framework/motion/gsap'
import { beforeAll, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref, withDirectives } from 'vue'
import OverlayTransition from '../src/components/OverlayTransition.vue'
import { useEnterMotion } from '../src/motion/enter.ts'
import type { EnterValue } from '../src/motion/enter.ts'
import { Dialog, Menu, MomoUI, ToastViewport, useToast } from '../src/index.ts'

const settle = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 60))
  await flushPromises()
}

const kit = (motion?: object | false) => ({ stubs: { 'transition': false, 'transition-group': false }, plugins: [[MomoUI, { preset: false, motion }]] as never })

describe('overlays on GSAP', () => {
  beforeAll(async () => {
    await loadGsap()
  })

  it('opens and closes a menu by GSAP and removes it at the end', async () => {
    const wrapper = mount(Menu, {
      attachTo: document.body,
      props: { items: [{ label: 'Edit' }], placement: 'bottom-start' },
      slots: { trigger: '<template #trigger="{ props }"><button id="more" v-bind="props">More</button></template>' },
      global: kit(),
    })
    await wrapper.find('#more').trigger('click')
    await nextTick()
    const popup = document.querySelector('[role="menu"]') as HTMLElement
    const [tween] = (await loadGsap()).getTweensOf(popup)
    expect(popup.className).not.toContain('m-pop-enter')
    expect(String(tween?.vars.transformOrigin)).toContain('0%')
    await settle()
    await wrapper.find('#more').trigger('click')
    await settle()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    wrapper.unmount()
  })

  it('plays a centred dialog and a side sheet with their backdrops', async () => {
    const open = ref(false)
    const wrapper = mount(defineComponent({
      setup: () => () => [h(Dialog, { open: open.value, title: 'A' }), h(Dialog, { open: open.value, title: 'B', position: 'end' })],
    }), { attachTo: document.body, global: kit({ overlays: { dialog: 'zoom-in' } }) })
    open.value = true
    await nextTick()
    const gsap = await loadGsap()
    const backdrops = [...document.querySelectorAll('[data-part="backdrop"]')]
    expect(backdrops.map(backdrop => gsap.getTweensOf(backdrop)[0]?.vars.opacity)).toEqual([1, 1])
    await settle()
    open.value = false
    await settle()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    wrapper.unmount()
  })

  it('folds a toast away when it goes', async () => {
    const wrapper = mount(ToastViewport, { attachTo: document.body, global: kit() })
    const toast = useToast()
    toast.clear()
    const id = toast.info('Saved', { duration: 0 })
    await settle()
    expect(document.body.textContent).toContain('Saved')
    toast.dismiss(id)
    await settle()
    expect(document.body.textContent).not.toContain('Saved')
    wrapper.unmount()
  })

  it('shows and hides at once without classes when motion is off', async () => {
    const shown = ref(false)
    const wrapper = mount(defineComponent({
      setup: () => () => h(OverlayTransition, { kind: 'menu' }, () => (shown.value ? h('p', { id: 'bare' }) : null)),
    }), { attachTo: document.body, global: kit(false) })
    shown.value = true
    await nextTick()
    expect(document.getElementById('bare')!.className).toBe('')
    shown.value = false
    await nextTick()
    expect(document.getElementById('bare')).toBeNull()
    wrapper.unmount()
  })
})

describe('v-enter', () => {
  const Probe = (value: EnterValue, unstyled = false) => defineComponent({
    props: { replay: { type: Number, default: 0 } },
    setup(props) {
      const vEnter = useEnterMotion(() => unstyled)
      return () => withDirectives(h('div', { id: 'probe' }, [h('i'), h('i')]), [[vEnter, typeof value === 'object' && value && !('from' in value) ? { ...value, replay: props.replay } : value]])
    },
  })
  const opacity = () => (document.getElementById('probe') as HTMLElement).style.opacity

  it('fades an element in on mount and the children one by one with a stagger', async () => {
    const one = mount(Probe('fade'), { attachTo: document.body, global: kit() })
    expect(opacity()).toBe('0')
    await settle()
    expect(opacity()).toBe('')
    one.unmount()
    const many = mount(Probe({ preset: 'fade-down', stagger: 0.01 }), { attachTo: document.body, global: kit() })
    expect((document.querySelector('#probe > i') as HTMLElement).style.opacity).toBe('0')
    many.unmount()
  })

  it('plays again only when the replay key changes', async () => {
    const wrapper = mount(Probe({ preset: 'fade' }), { attachTo: document.body, global: kit() })
    await settle()
    await wrapper.setProps({ replay: 0 })
    expect(opacity()).toBe('')
    await wrapper.setProps({ replay: 1 })
    expect(opacity()).toBe('0')
    wrapper.unmount()
  })

  it('stays still when turned off, unstyled or with motion off', () => {
    for (const [value, unstyled, motion] of [[false, false, undefined], ['fade', true, undefined], ['fade', false, false]] as const) {
      const wrapper = mount(Probe(value, unstyled), { attachTo: document.body, global: kit(motion) })
      expect(opacity()).toBe('')
      wrapper.unmount()
    }
  })

  it('takes a preset object of momo-motion as it is', () => {
    const wrapper = mount(Probe({ from: { opacity: 0 } }), { attachTo: document.body, global: kit() })
    expect(opacity()).toBe('0')
    wrapper.unmount()
  })
})
