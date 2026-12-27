import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { Popover } from '../src/index.ts'

const viewport = (sizes: Partial<VisualViewport> = {}) => {
  const view = Object.assign(new EventTarget(), { scale: 1, height: window.innerHeight, width: 390, offsetTop: 0, offsetLeft: 0, ...sizes })
  vi.stubGlobal('visualViewport', view)
  return view
}

const popover = async (sheet: boolean) => {
  const wrapper = mount(Popover, { attachTo: document.body, props: { open: true, sheet }, slots: { trigger: () => h('button', 'Open'), default: () => h('p', 'Text') } })
  await nextTick()
  await nextTick()
  return { wrapper, popup: document.querySelector<HTMLElement>('.m-popover-popup')! }
}

const tap = (el: Element) => {
  el.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
  el.dispatchEvent(new Event('pointerup', { bubbles: true, composed: true }))
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('the sheet of a Popover', () => {
  it('leaves the place of the keyboard free and stops following once closed', async () => {
    const view = viewport({ height: window.innerHeight - 300 })
    const { wrapper, popup } = await popover(true)
    expect(popup.style.getPropertyValue('--_sheet-lift')).toBe('300px')
    expect(popup.style.getPropertyValue('--_sheet-room')).toBe(`${window.innerHeight - 300}px`)
    view.scale = 2
    view.dispatchEvent(new Event('resize'))
    expect(popup.style.getPropertyValue('--_sheet-lift')).toBe('0px')
    expect(popup.style.getPropertyValue('--_sheet-room')).toBe('100dvh')
    wrapper.unmount()
    view.scale = 1
    view.dispatchEvent(new Event('scroll'))
    expect(popup.style.getPropertyValue('--_sheet-lift')).toBe('0px')
  })

  it('does not touch a popover that is not a sheet', async () => {
    viewport()
    const { wrapper, popup } = await popover(false)
    expect(popup.style.getPropertyValue('--_sheet-lift')).toBe('')
    wrapper.unmount()
  })

  it.each([[true, 0], [false, 1]])('when drawn as a sheet %s, a tap outside clicks the page %i times', async (drawn, clicks) => {
    viewport()
    const under = document.body.appendChild(document.createElement('button'))
    const click = vi.fn()
    under.addEventListener('click', click)
    const { wrapper, popup } = await popover(true)
    if (drawn) {
      popup.style.setProperty('--_sheet', '1')
    }
    tap(under)
    await nextTick()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(click).toHaveBeenCalledTimes(clicks)
    await new Promise(resolve => setTimeout(resolve, 5))
    under.click()
    expect(click).toHaveBeenCalledTimes(clicks + 1)
    wrapper.unmount()
  })
})
