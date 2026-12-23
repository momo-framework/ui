import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { useFloating } from '../src/index.ts'
import type { FloatingOptions } from '../src/composables/floating.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

const host = (setup: () => unknown) => mount(defineComponent({ setup, render: () => h('div') }), { attachTo: document.body })
const rect = (left: number, top: number, width = 100, height = 30) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const anchored = () => {
  vi.stubGlobal('CSS', { supports: () => true })
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    fn()
    return 1
  })
}

describe('useFloating with CSS anchors', () => {
  it('shares one anchor name between two layers of one button and gives the own name back when both are closed', async () => {
    anchored()
    const button = document.createElement('button')
    button.style.setProperty('anchor-name', '--own')
    const tip = ref<HTMLElement | null>(document.createElement('div'))
    const menu = ref<HTMLElement | null>(document.createElement('div'))
    document.body.append(button, tip.value!, menu.value!)
    const tipOpen = ref(true)
    const menuOpen = ref(true)
    let tipApi!: ReturnType<typeof useFloating>
    let menuApi!: ReturnType<typeof useFloating>
    const wrapper = host(() => {
      tipApi = useFloating(ref(button), tip, tipOpen)
      menuApi = useFloating(ref(button), menu, menuOpen)
    })
    await tick()
    const name = button.style.getPropertyValue('anchor-name')
    expect(name).toMatch(/^--m-anchor-/)
    expect(tipApi.style.value['position-anchor']).toBe(name)
    expect(menuApi.style.value['position-anchor']).toBe(name)
    tipOpen.value = false
    tip.value = null
    await tick()
    expect(button.style.getPropertyValue('anchor-name')).toBe(name)
    menuOpen.value = false
    await tick()
    expect(button.style.getPropertyValue('anchor-name')).toBe('--own')
    wrapper.unmount()
    expect(button.style.getPropertyValue('anchor-name')).toBe('--own')
  })

  it('pins a closing popup where it stands, so its field may move, hide or go away', async () => {
    anchored()
    const button = document.createElement('button')
    const popup = document.createElement('div')
    popup.style.cssText = 'width: 240px; z-index: 7'
    document.body.append(button, popup)
    const drawn = vi.spyOn(popup, 'getBoundingClientRect').mockReturnValue(new DOMRect(100.4, 230.25, 240, 120))
    vi.spyOn(popup, 'offsetLeft', 'get').mockReturnValue(100)
    vi.spyOn(popup, 'offsetTop', 'get').mockReturnValue(230)
    const shown = ref<HTMLElement | null>(popup)
    const open = ref(true)
    let api!: ReturnType<typeof useFloating>
    const wrapper = host(() => {
      api = useFloating(ref(button), shown, open)
    })
    await tick()
    popup.style.setProperty('position-anchor', '--m-anchor')
    open.value = false
    expect(popup.style.getPropertyValue('position-anchor')).toBe('')
    expect([popup.style.top, popup.style.left, popup.style.width]).toEqual(['230.25px', '100.4px', '240px'])
    expect(api.style.value['position-area']).toBeUndefined()
    await tick()
    expect(button.style.getPropertyValue('anchor-name')).toBe('')

    open.value = true
    await tick()
    expect(api.style.value['position-anchor']).toBe(button.style.getPropertyValue('anchor-name'))
    api.style.value = { ...api.style.value, zIndex: '12' }
    drawn.mockReturnValue(new DOMRect(112, 236, 228, 114))
    open.value = false
    expect(api.style.value, 'a popup still growing is pinned by its layout, not by its scale').toMatchObject({ top: '230px', left: '100px', zIndex: '12' })

    await tick()
    open.value = true
    shown.value = null
    await tick()
    open.value = false
    await tick()
    expect(button.style.getPropertyValue('anchor-name')).toBe('')
    wrapper.unmount()
  })

  it('takes a new anchor while open and frees the old one', async () => {
    anchored()
    const first = document.createElement('button')
    const second = document.createElement('button')
    const popup = document.createElement('div')
    document.body.append(first, second, popup)
    const anchor = ref<HTMLElement>(first)
    const wrapper = host(() => useFloating(anchor, ref(popup), ref(true)))
    await tick()
    expect(first.style.getPropertyValue('anchor-name')).not.toBe('')
    anchor.value = second
    await tick()
    expect(first.style.getPropertyValue('anchor-name')).toBe('')
    expect(second.style.getPropertyValue('anchor-name')).toMatch(/^--m-anchor-/)
    wrapper.unmount()
  })
})

describe('useFloating computed by script', () => {
  it('applies a new width and gap to an open layer and follows a new popup', async () => {
    vi.stubGlobal('CSS', { supports: () => false })
    const button = document.createElement('button')
    const popup = ref<HTMLElement>(document.createElement('div'))
    document.body.append(button, popup.value)
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(rect(100, 100))
    const options = ref<FloatingOptions>({ placement: 'bottom-start', offset: 4 })
    let api!: ReturnType<typeof useFloating>
    const observed: Element[] = []
    vi.stubGlobal('ResizeObserver', vi.fn(function (this: ResizeObserver) {
      this.observe = (element: Element) => void observed.push(element)
      this.disconnect = () => void (observed.length = 0)
    }))
    const wrapper = host(() => {
      api = useFloating(ref(button), popup, ref(true), options)
    })
    await tick()
    expect(api.style.value.top).toBe('134px')
    options.value = { placement: 'bottom-start', offset: 10, matchWidth: true }
    await tick()
    await new Promise(resolve => requestAnimationFrame(resolve))
    expect(api.style.value.top).toBe('140px')
    expect(api.style.value.width).toBe('100px')
    const next = document.createElement('div')
    document.body.append(next)
    popup.value = next
    await tick()
    expect(observed).toContain(next)
    wrapper.unmount()
  })

  it('keeps the layer inside the visual viewport above a phone keyboard', async () => {
    vi.stubGlobal('CSS', { supports: () => false })
    const visual = Object.assign(new EventTarget(), { offsetTop: 0, offsetLeft: 0, width: 400, height: 300 })
    vi.stubGlobal('visualViewport', visual)
    const button = document.createElement('button')
    const popup = document.createElement('div')
    Object.defineProperty(popup, 'offsetHeight', { value: 150 })
    Object.defineProperty(popup, 'offsetWidth', { value: 200 })
    document.body.append(button, popup)
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(rect(20, 250))
    let api!: ReturnType<typeof useFloating>
    const wrapper = host(() => {
      api = useFloating(ref(button), ref(popup), ref(true), { placement: 'bottom-start' })
    })
    await tick()
    expect(api.placement.value).toBe('top-start')
    expect(api.style.value.top).toBe('96px')
    visual.offsetTop = 200
    visual.dispatchEvent(new Event('scroll'))
    await new Promise(resolve => requestAnimationFrame(resolve))
    expect(api.placement.value).toBe('bottom-start')
    expect(api.style.value.top).toBe('284px')
    wrapper.unmount()
  })
})
